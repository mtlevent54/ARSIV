import {
  CASES,
  COOLERS,
  CPUS,
  GPUS,
  MOTHERBOARDS,
  PSUS,
  RAMS,
  STORAGES,
} from '../data/catalog';
import {
  BuildEvaluation,
  CaseComponent,
  CompatibilityCheckItem,
  CompatibilityCheckRule,
  ComponentCategory,
  CoolerComponent,
  CpuComponent,
  GpuComponent,
  MemoryPreference,
  MemoryType,
  MotherboardComponent,
  PcBuild,
  PcComponent,
  PsuComponent,
  RamComponent,
  UsageProfile,
} from '../types/pc';
import { calculateEffectivePrice } from './pricing';

export const EMPTY_BUILD: PcBuild = {
  cpu: null,
  motherboard: null,
  ram: null,
  gpu: null,
  storage: null,
  psu: null,
  cooler: null,
  case: null,
};

export function calculateEstimatedWattage(build: Partial<PcBuild>): number {
  const cpuTdp = build.cpu?.tdpWatts ?? 0;
  const gpuTdp = build.gpu?.tdpWatts ?? 0;
  const baseOverhead = build.cpu || build.motherboard ? 75 : 0;
  return cpuTdp + gpuTdp + baseOverhead;
}

export function calculateRecommendedPsu(build: Partial<PcBuild>): number {
  const estimated = calculateEstimatedWattage(build);
  const fromEstimated = estimated > 0 ? Math.ceil((estimated * 1.3) / 50) * 50 : 0;
  const fromGpu = build.gpu?.recommendedPsuWatts ?? 0;
  return Math.max(fromEstimated, fromGpu, estimated > 0 ? 450 : 0);
}

export function detectBuildMemoryType(build: Partial<PcBuild>): MemoryType | null {
  if (build.motherboard) return build.motherboard.memoryType;
  if (build.ram) return build.ram.memoryType;
  if (build.cpu && build.cpu.supportedMemory.length === 1) {
    return build.cpu.supportedMemory[0];
  }
  return null;
}

export function matchesMemoryPreference(
  category: ComponentCategory,
  item: PcComponent,
  pref: MemoryPreference
): boolean {
  if (pref === 'ALL') return true;
  if (category === 'cpu') {
    return (item as CpuComponent).supportedMemory.includes(pref);
  }
  if (category === 'motherboard') {
    return (item as MotherboardComponent).memoryType === pref;
  }
  if (category === 'ram') {
    return (item as RamComponent).memoryType === pref;
  }
  return true;
}

export function checkCandidateCompatibility(
  category: ComponentCategory,
  candidate: PcComponent,
  build: PcBuild
): CompatibilityCheckItem {
  const reasons: string[] = [];
  const warnings: string[] = [];

  if (category === 'cpu') {
    const cpu = candidate as CpuComponent;
    if (build.motherboard && build.motherboard.socket !== cpu.socket) {
      reasons.push(
        `Soket uyumsuz: İşlemci ${cpu.socket}, seçili anakart ${build.motherboard.socket}.`
      );
    }
    if (
      build.motherboard &&
      !cpu.supportedMemory.includes(build.motherboard.memoryType)
    ) {
      reasons.push(
        `Bellek nesli uyumsuz: İşlemci ${cpu.supportedMemory.join('/')}, anakart ${build.motherboard.memoryType}.`
      );
    }
    if (build.ram && !cpu.supportedMemory.includes(build.ram.memoryType)) {
      reasons.push(
        `RAM uyumsuz: İşlemci ${cpu.supportedMemory.join('/')}, seçili RAM ${build.ram.memoryType}.`
      );
    }
    if (build.cooler && !build.cooler.supportedSockets.includes(cpu.socket)) {
      reasons.push(`Seçili soğutucu ${cpu.socket} soketini desteklemiyor.`);
    }
    if (build.cooler && cpu.tdpWatts > build.cooler.maxTdpWatts) {
      warnings.push(
        `İşlemci (${cpu.tdpWatts}W) seçili soğutucunun kapasitesini (${build.cooler.maxTdpWatts}W) zorlayabilir.`
      );
    }
    if (!cpu.includesStockCooler && !build.cooler) {
      warnings.push('Bu işlemci kutusundan soğutucu çıkmaz, soğutucu eklemelisiniz.');
    }
  }

  if (category === 'motherboard') {
    const mb = candidate as MotherboardComponent;
    if (build.cpu && build.cpu.socket !== mb.socket) {
      reasons.push(`Soket uyumsuz: Anakart ${mb.socket}, seçili işlemci ${build.cpu.socket}.`);
    }
    if (build.cpu && !build.cpu.supportedMemory.includes(mb.memoryType)) {
      reasons.push(
        `Bellek uyumsuz: Seçili işlemci ${mb.memoryType} desteklemiyor.`
      );
    }
    if (build.ram && build.ram.memoryType !== mb.memoryType) {
      reasons.push(
        `RAM uyumsuz: Anakart ${mb.memoryType}, seçili RAM ${build.ram.memoryType}.`
      );
    }
    if (build.ram) {
      const ramQty = Math.max(1, build.ram.quantity ?? 1);
      const ramTotalModules = build.ram.modules * ramQty;
      const ramTotalCap = build.ram.capacityGb * ramQty;
      if (ramTotalModules > mb.memorySlots) {
        reasons.push(
          `Slot yetersiz: Seçili RAM (${ramQty} adet · ${ramTotalModules} modül) için anakartta ${mb.memorySlots} slot var.`
        );
      }
      if (mb.maxMemoryGb > 0 && ramTotalCap > mb.maxMemoryGb) {
        reasons.push(
          `Bellek kapasitesi sınırı: Seçili RAM (${ramTotalCap} GB), anakartın ${mb.maxMemoryGb} GB sınırını aşıyor.`
        );
      }
    }
    if (build.case && !build.case.supportedFormFactors.includes(mb.formFactor)) {
      reasons.push(
        `Kasa boyutu uyumsuz: ${mb.formFactor} anakart, seçili kasaya (${build.case.supportedFormFactors.join('/')}) sığmaz.`
      );
    }
  }

  if (category === 'ram') {
    const ram = candidate as RamComponent;
    const qty = Math.max(1, ram.quantity ?? 1);
    const totalModules = ram.modules * qty;
    const totalCapacityGb = ram.capacityGb * qty;

    if (build.motherboard && build.motherboard.memoryType !== ram.memoryType) {
      reasons.push(
        `DDR uyumsuz: Seçili anakart ${build.motherboard.memoryType}, bu RAM ${ram.memoryType}.`
      );
    }
    if (build.motherboard && totalModules > build.motherboard.memorySlots) {
      reasons.push(
        qty > 1
          ? `Slot yetersiz: ${qty} adet (${totalModules} modül) seçildi, seçili anakartta ${build.motherboard.memorySlots} slot var.`
          : `Slot yetersiz: Bu kit ${ram.modules} modül, anakartta ${build.motherboard.memorySlots} slot var.`
      );
    } else if (!build.motherboard && totalModules > 4) {
      warnings.push(
        `Toplam ${totalModules} modül seçildi; standart 4 slotlu anakartlara sığmayabilir.`
      );
    }
    if (
      build.motherboard &&
      build.motherboard.maxMemoryGb > 0 &&
      totalCapacityGb > build.motherboard.maxMemoryGb
    ) {
      reasons.push(
        `Kapasite sınırı aşıldı: Toplam ${totalCapacityGb} GB, anakart en fazla ${build.motherboard.maxMemoryGb} GB destekliyor.`
      );
    }
    if (build.cpu && !build.cpu.supportedMemory.includes(ram.memoryType)) {
      reasons.push(
        `İşlemci uyumsuz: ${build.cpu.model} yalnızca ${build.cpu.supportedMemory.join('/')} destekler.`
      );
    }
    if (totalModules === 1) {
      warnings.push(
        'Tek kanal (1 adet) RAM seçildi: Çift kanal için adedi 2 yapın, aksi halde tek kanal kullanımda uyumsuzluk veya performans kaybı olabilir.'
      );
    }
  }

  if (category === 'gpu') {
    const gpu = candidate as GpuComponent;
    if (build.case && gpu.lengthMm > build.case.maxGpuLengthMm) {
      reasons.push(
        `Kasaya sığmıyor: Kart ${gpu.lengthMm} mm, kasa sınırı ${build.case.maxGpuLengthMm} mm.`
      );
    }
    if (build.psu) {
      const est = (build.cpu?.tdpWatts ?? 65) + gpu.tdpWatts + 75;
      if (build.psu.wattage < est) {
        reasons.push(
          `Güç kaynağı yetersiz: Tahmini tüketim ${est}W, seçili PSU ${build.psu.wattage}W.`
        );
      } else if (build.psu.wattage < gpu.recommendedPsuWatts) {
        warnings.push(
          `Üretici bu kart için en az ${gpu.recommendedPsuWatts}W PSU önermektedir (mevcut: ${build.psu.wattage}W).`
        );
      }
    }
  }

  if (category === 'storage') {
    const ssd = candidate as PcComponent & { interfaceType: string };
    if (build.motherboard && ssd.interfaceType.includes('5.0') && build.motherboard.pcieGen < 5) {
      warnings.push(
        `Anakart PCIe ${build.motherboard.pcieGen}.0 destekli; PCIe 5.0 SSD tam hızında çalışmayacaktır.`
      );
    }
  }

  if (category === 'psu') {
    const psu = candidate as PsuComponent;
    const est = calculateEstimatedWattage(build);
    const rec = calculateRecommendedPsu(build);
    if (est > 0 && psu.wattage < est) {
      reasons.push(`Güç yetersiz: Sistem tüketimi ~${est}W, bu PSU ${psu.wattage}W.`);
    } else if (rec > 0 && psu.wattage < rec) {
      warnings.push(`Güvenli pay için önerilen en az ${rec}W PSU (seçilen ${psu.wattage}W).`);
    }
  }

  if (category === 'cooler') {
    const cooler = candidate as CoolerComponent;
    if (build.cpu && !cooler.supportedSockets.includes(build.cpu.socket)) {
      reasons.push(`Soket uyumsuz: Seçili işlemci ${build.cpu.socket}.`);
    }
    if (build.case) {
      if (cooler.coolerType === 'Hava Soğutma' && cooler.heightMm > build.case.maxCoolerHeightMm) {
        reasons.push(
          `Kasaya sığmıyor: Soğutucu ${cooler.heightMm} mm, kasa sınırı ${build.case.maxCoolerHeightMm} mm.`
        );
      }
      if (cooler.coolerType === 'Sıvı Soğutma' && cooler.radiatorMm > build.case.maxRadiatorMm) {
        reasons.push(
          `Radyatör sığmıyor: ${cooler.radiatorMm} mm radyatör, kasa sınırı ${build.case.maxRadiatorMm} mm.`
        );
      }
    }
    if (build.cpu && build.cpu.tdpWatts > cooler.maxTdpWatts) {
      warnings.push(
        `İşlemci TDP (${build.cpu.tdpWatts}W) için daha güçlü soğutma önerilir.`
      );
    }
  }

  if (category === 'case') {
    const pcCase = candidate as CaseComponent;
    if (
      build.motherboard &&
      !pcCase.supportedFormFactors.includes(build.motherboard.formFactor)
    ) {
      reasons.push(
        `Anakart sığmaz: Seçili anakart ${build.motherboard.formFactor}, bu kasa ${pcCase.supportedFormFactors.join('/')}.`
      );
    }
    if (build.gpu && build.gpu.lengthMm > pcCase.maxGpuLengthMm) {
      reasons.push(
        `GPU sığmaz: Seçili GPU ${build.gpu.lengthMm} mm, kasa sınırı ${pcCase.maxGpuLengthMm} mm.`
      );
    }
    if (build.cooler) {
      if (
        build.cooler.coolerType === 'Hava Soğutma' &&
        build.cooler.heightMm > pcCase.maxCoolerHeightMm
      ) {
        reasons.push(
          `Soğutucu sığmaz: ${build.cooler.heightMm} mm > kasa limiti ${pcCase.maxCoolerHeightMm} mm.`
        );
      }
      if (
        build.cooler.coolerType === 'Sıvı Soğutma' &&
        build.cooler.radiatorMm > pcCase.maxRadiatorMm
      ) {
        reasons.push(
          `Radyatör sığmaz: ${build.cooler.radiatorMm} mm > kasa limiti ${pcCase.maxRadiatorMm} mm.`
        );
      }
    }
  }

  return {
    compatible: reasons.length === 0,
    reasons,
    warnings,
  };
}

export function evaluateBuild(build: PcBuild): BuildEvaluation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const rules: CompatibilityCheckRule[] = [];

  // 1. CPU & Motherboard socket
  if (build.cpu && build.motherboard) {
    if (build.cpu.socket !== build.motherboard.socket) {
      const msg = `İşlemci (${build.cpu.socket}) ve anakart (${build.motherboard.socket}) soketleri eşleşmiyor.`;
      errors.push(msg);
      rules.push({ id: 'socket', label: 'Soket Uyumu', status: 'error', detail: msg });
    } else {
      rules.push({
        id: 'socket',
        label: 'Soket Uyumu',
        status: 'pass',
        detail: `${build.cpu.socket} soketi doğrulandı.`,
      });
    }
  } else {
    rules.push({
      id: 'socket',
      label: 'Soket Uyumu',
      status: 'pending',
      detail: 'İşlemci ve anakart seçildiğinde denetlenir.',
    });
  }

  // 2. DDR4 / DDR5 Memory generation & Slot count
  const ramQty = build.ram ? Math.max(1, build.ram.quantity ?? 1) : 1;
  const ramTotalModules = build.ram ? build.ram.modules * ramQty : 0;
  const ramTotalCap = build.ram ? build.ram.capacityGb * ramQty : 0;

  if (build.motherboard && build.ram) {
    if (build.motherboard.memoryType !== build.ram.memoryType) {
      const msg = `Anakart (${build.motherboard.memoryType}) ile RAM (${build.ram.memoryType}) nesli uyumsuz.`;
      errors.push(msg);
      rules.push({ id: 'ddr', label: 'DDR4 / DDR5 & Slot Uyumu', status: 'error', detail: msg });
    } else if (build.cpu && !build.cpu.supportedMemory.includes(build.ram.memoryType)) {
      const msg = `İşlemci ${build.ram.memoryType} bellek mimarisini desteklemiyor.`;
      errors.push(msg);
      rules.push({ id: 'ddr', label: 'DDR4 / DDR5 & Slot Uyumu', status: 'error', detail: msg });
    } else if (ramTotalModules > build.motherboard.memorySlots) {
      const msg =
        ramQty > 1
          ? `RAM toplam ${ramTotalModules} modül (${ramQty} adet) ancak anakartta ${build.motherboard.memorySlots} slot bulunuyor.`
          : `RAM kitinde ${build.ram.modules} modül var ancak anakartta ${build.motherboard.memorySlots} slot bulunuyor.`;
      errors.push(msg);
      rules.push({ id: 'ddr', label: 'DDR4 / DDR5 & Slot Uyumu', status: 'error', detail: msg });
    } else if (
      build.motherboard.maxMemoryGb > 0 &&
      ramTotalCap > build.motherboard.maxMemoryGb
    ) {
      const msg = `Toplam ${ramTotalCap}GB RAM seçildi ancak anakart en fazla ${build.motherboard.maxMemoryGb}GB destekliyor.`;
      errors.push(msg);
      rules.push({ id: 'ddr', label: 'DDR4 / DDR5 & Slot Uyumu', status: 'error', detail: msg });
    } else if (ramTotalModules === 1) {
      rules.push({
        id: 'ddr',
        label: 'DDR4 / DDR5 & Slot Uyumu',
        status: 'warning',
        detail: `${build.ram.memoryType} · ${ramTotalCap}GB (Tek Kanal) — Çift kanal için adedi 2 yapın.`,
      });
    } else {
      rules.push({
        id: 'ddr',
        label: 'DDR4 / DDR5 & Slot Uyumu',
        status: 'pass',
        detail: `${build.ram.memoryType} · ${ramTotalCap}GB (${ramTotalModules} modül · ${build.ram.speedMhz} MHz) uyumlu.`,
      });
    }
  } else if (build.cpu && build.motherboard && !build.cpu.supportedMemory.includes(build.motherboard.memoryType)) {
    const msg = `İşlemci (${build.cpu.supportedMemory.join('/')}) ile anakart (${build.motherboard.memoryType}) bellek tipi uyuşmuyor.`;
    errors.push(msg);
    rules.push({ id: 'ddr', label: 'DDR4 / DDR5 & Slot Uyumu', status: 'error', detail: msg });
  } else if (build.ram && ramTotalModules === 1) {
    rules.push({
      id: 'ddr',
      label: 'DDR4 / DDR5 & Slot Uyumu',
      status: 'warning',
      detail: `${build.ram.memoryType} · ${ramTotalCap}GB (Tek Kanal) — Bu RAM’den adedi 2 yapmanız önerilir.`,
    });
  } else {
    rules.push({
      id: 'ddr',
      label: 'DDR4 / DDR5 & Slot Uyumu',
      status: 'pending',
      detail: 'Anakart ve RAM seçildiğinde otomatik doğrulanır.',
    });
  }

  // 3. Case & Motherboard form factor + GPU length
  if (build.case) {
    const caseIssues: string[] = [];
    if (build.motherboard && !build.case.supportedFormFactors.includes(build.motherboard.formFactor)) {
      caseIssues.push(
        `${build.motherboard.formFactor} anakart bu kasaya (${build.case.supportedFormFactors.join('/')}) sığmaz.`
      );
    }
    if (build.gpu && build.gpu.lengthMm > build.case.maxGpuLengthMm) {
      caseIssues.push(
        `Ekran kartı (${build.gpu.lengthMm} mm), kasa sınırını (${build.case.maxGpuLengthMm} mm) aşıyor.`
      );
    }
    if (caseIssues.length > 0) {
      errors.push(...caseIssues);
      rules.push({
        id: 'case-fit',
        label: 'Kasa & Fiziksel Ölçüler',
        status: 'error',
        detail: caseIssues[0],
      });
    } else if (build.motherboard || build.gpu) {
      rules.push({
        id: 'case-fit',
        label: 'Kasa & Fiziksel Ölçüler',
        status: 'pass',
        detail: `${build.motherboard ? build.motherboard.formFactor : 'Kasa'}${build.gpu ? ` · GPU ${build.gpu.lengthMm}/${build.case.maxGpuLengthMm} mm` : ''} sığıyor.`,
      });
    } else {
      rules.push({
        id: 'case-fit',
        label: 'Kasa & Fiziksel Ölçüler',
        status: 'pending',
        detail: 'Anakart veya GPU eklendiğinde ölçüler denetlenir.',
      });
    }
  } else {
    rules.push({
      id: 'case-fit',
      label: 'Kasa & Fiziksel Ölçüler',
      status: 'pending',
      detail: 'Kasa seçildiğinde fiziksel ölçüler denetlenir.',
    });
  }

  // 4. Cooler & CPU / Case
  if (build.cooler) {
    const coolerErrors: string[] = [];
    if (build.cpu && !build.cooler.supportedSockets.includes(build.cpu.socket)) {
      coolerErrors.push(`Soğutucu ${build.cpu.socket} soketini desteklemiyor.`);
    }
    if (build.case) {
      if (
        build.cooler.coolerType === 'Hava Soğutma' &&
        build.cooler.heightMm > build.case.maxCoolerHeightMm
      ) {
        coolerErrors.push(
          `Soğutucu yüksekliği (${build.cooler.heightMm} mm) kasa sınırını (${build.case.maxCoolerHeightMm} mm) aşıyor.`
        );
      }
      if (
        build.cooler.coolerType === 'Sıvı Soğutma' &&
        build.cooler.radiatorMm > build.case.maxRadiatorMm
      ) {
        coolerErrors.push(
          `${build.cooler.radiatorMm} mm radyatör kasa desteğini (${build.case.maxRadiatorMm} mm) aşıyor.`
        );
      }
    }
    if (coolerErrors.length > 0) {
      errors.push(...coolerErrors);
      rules.push({
        id: 'cooler',
        label: 'Soğutma Uyumu',
        status: 'error',
        detail: coolerErrors[0],
      });
    } else if (build.cpu && build.cpu.tdpWatts > build.cooler.maxTdpWatts) {
      const warn = `${build.cpu.model} (${build.cpu.tdpWatts}W) için soğutucu kapasitesi (${build.cooler.maxTdpWatts}W) sınırda.`;
      warnings.push(warn);
      rules.push({ id: 'cooler', label: 'Soğutma Uyumu', status: 'warning', detail: warn });
    } else {
      rules.push({
        id: 'cooler',
        label: 'Soğutma Uyumu',
        status: 'pass',
        detail: `${build.cooler.coolerType} montaj ve TDP kapasitesi uygun.`,
      });
    }
  } else if (build.cpu && !build.cpu.includesStockCooler) {
    const warn = `${build.cpu.model} kutusundan soğutucu çıkmıyor; soğutucu seçmelisiniz.`;
    warnings.push(warn);
    rules.push({ id: 'cooler', label: 'Soğutma Uyumu', status: 'warning', detail: warn });
  } else {
    rules.push({
      id: 'cooler',
      label: 'Soğutma Uyumu',
      status: build.cpu?.includesStockCooler ? 'pass' : 'pending',
      detail: build.cpu?.includesStockCooler
        ? 'İşlemci stok soğutucu ile gelir (isteğe bağlı yükseltilebilir).'
        : 'İşlemci seçildiğinde soğutma ihtiyacı kontrol edilir.',
    });
  }

  // 5. Power & PSU
  const estimatedWattage = calculateEstimatedWattage(build);
  const recommendedPsuWatts = calculateRecommendedPsu(build);
  if (build.psu && estimatedWattage > 0) {
    if (build.psu.wattage < estimatedWattage) {
      const msg = `PSU kapasitesi (${build.psu.wattage}W) tahmini sistem yükünün (${estimatedWattage}W) altında.`;
      errors.push(msg);
      rules.push({ id: 'psu', label: 'Güç Kapasitesi', status: 'error', detail: msg });
    } else if (build.psu.wattage < recommendedPsuWatts) {
      const warn = `PSU (${build.psu.wattage}W) çalışır ancak güvenli pay için ${recommendedPsuWatts}W önerilir.`;
      warnings.push(warn);
      rules.push({ id: 'psu', label: 'Güç Kapasitesi', status: 'warning', detail: warn });
    } else {
      rules.push({
        id: 'psu',
        label: 'Güç Kapasitesi',
        status: 'pass',
        detail: `${build.psu.wattage}W PSU, ~${estimatedWattage}W yük için güvenli pay bırakıyor.`,
      });
    }
  } else {
    rules.push({
      id: 'psu',
      label: 'Güç Kapasitesi',
      status: 'pending',
      detail: 'Parçalar ve PSU seçildiğinde güç dengesi hesaplanır.',
    });
  }

  // Additional advisory checks
  if (build.cpu && !build.cpu.integratedGraphics && !build.gpu) {
    warnings.push(
      `${build.cpu.model} dahili grafik birimi içermez; görüntü alabilmek için ekran kartı eklemelisiniz.`
    );
  }
  if (build.ram && ramTotalModules === 1) {
    warnings.push(
      'Tek modül (1 adet) RAM seçildi: Çift kanal için adedi 2 yapın, aksi halde tek kanal kullanımda uyumsuzluk veya performans düşüşü olabilir.'
    );
  }
  if (!build.motherboard && build.ram && ramTotalModules > 4) {
    warnings.push(
      `Toplam ${ramTotalModules} modül RAM seçildi; standart 4 slotlu masaüstü anakartlara sığmayabilir.`
    );
  }
  if (
    build.motherboard &&
    build.storage &&
    build.storage.interfaceType.includes('5.0') &&
    build.motherboard.pcieGen < 5
  ) {
    warnings.push(
      `PCIe 5.0 SSD, PCIe ${build.motherboard.pcieGen}.0 anakartta daha düşük hızda çalışır.`
    );
  }

  const parts = Object.values(build).filter((p): p is PcComponent => p !== null);
  const totalPrice = parts.reduce((sum, p) => sum + p.price, 0);

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    rules,
    totalPrice,
    estimatedWattage,
    recommendedPsuWatts,
    selectedCount: parts.length,
    detectedMemoryType: detectBuildMemoryType(build),
  };
}

/**
 * Smart budget matcher: builds a 100% compatible 8-part (or 7-part for office iGPU) system
 * optimized for the user's budget, usage profile, and DDR4/DDR5 preference.
 */
export function matchBuildToBudget(
  targetBudget: number,
  usageProfile: UsageProfile,
  memoryPreference: MemoryPreference
): { build: PcBuild; overBudget: boolean } {
  const safeBudget = Math.max(targetBudget, 15000);

  const weights: Record<
    UsageProfile,
    { cpu: number; gpu: number; ram: number; storage: number; mb: number; cooler: number; case: number }
  > = {
    gaming: { cpu: 1.35, gpu: 2.4, ram: 0.75, storage: 0.55, mb: 0.6, cooler: 0.35, case: 0.35 },
    workstation: { cpu: 2.1, gpu: 1.5, ram: 1.35, storage: 0.9, mb: 0.85, cooler: 0.55, case: 0.4 },
    office: { cpu: 1.6, gpu: 0.4, ram: 1.0, storage: 1.0, mb: 0.85, cooler: 0.35, case: 0.5 },
  };

  const w = weights[usageProfile];

  const candidateCpus = CPUS.filter((c) =>
    memoryPreference === 'ALL' ? true : c.supportedMemory.includes(memoryPreference)
  );

  let bestBuild: PcBuild | null = null;
  let bestScore = -Infinity;
  let cheapestValidBuild: PcBuild | null = null;
  let cheapestValidPrice = Infinity;

  const minCasePrice = Math.min(...CASES.map((c) => c.price));
  const minPsuPrice = Math.min(...PSUS.map((p) => p.price));

  for (const rawCpu of candidateCpus) {
    const { finalPrice: cpuEffectivePrice } = calculateEffectivePrice(
      'cpu',
      rawCpu,
      rawCpu.price,
      'Kutusuz'
    );
    const cpu: CpuComponent = {
      ...rawCpu,
      price: cpuEffectivePrice,
      packageType: 'Kutusuz',
    };

    const validMbs = MOTHERBOARDS.filter(
      (mb) =>
        mb.price > 0 &&
        mb.socket === cpu.socket &&
        cpu.supportedMemory.includes(mb.memoryType) &&
        (memoryPreference === 'ALL' || mb.memoryType === memoryPreference)
    )
      .slice(0, 24)
      .map((mb) => ({
        ...mb,
        price: calculateEffectivePrice('motherboard', mb, mb.price).finalPrice,
      }));

    for (const mb of validMbs) {
      const validRams = RAMS.filter(
        (r) => r.price > 0 && r.memoryType === mb.memoryType && r.modules <= mb.memorySlots
      )
        .sort((a, b) => a.price - b.price)
        .slice(0, 16)
        .map((r) => ({
          ...r,
          price: calculateEffectivePrice('ram', r, r.price).finalPrice,
        }));

      const gpuPool: (GpuComponent | null)[] =
        usageProfile === 'office' && cpu.integratedGraphics
          ? [null, GPUS[0], GPUS[1], GPUS[2]]
          : GPUS;

      for (const gpu of gpuPool) {
        const corePrice = cpu.price + mb.price + (gpu?.price ?? 0);
        if (corePrice + minCasePrice + minPsuPrice > safeBudget && cheapestValidBuild !== null) {
          continue;
        }

        const estWattage = cpu.tdpWatts + (gpu?.tdpWatts ?? 0) + 75;
        const recPsu = Math.max(
          Math.ceil((estWattage * 1.3) / 50) * 50,
          gpu?.recommendedPsuWatts ?? 450
        );

        const adequatePsus = PSUS.filter((p) => p.wattage >= recPsu).sort(
          (a, b) => a.price - b.price
        );
        if (adequatePsus.length === 0) continue;
        const cheapestAdequatePsu = adequatePsus[0];

        const compatibleCoolers: (CoolerComponent | null)[] = COOLERS.filter(
          (cl) => cl.supportedSockets.includes(cpu.socket) && cl.maxTdpWatts >= cpu.tdpWatts
        );
        if (cpu.includesStockCooler && usageProfile === 'office') {
          compatibleCoolers.unshift(null);
        }

        for (const ram of validRams) {
          if (
            ram.modules === 1 &&
            validRams.some((r) => r.modules === 2 && r.price <= ram.price + 1000)
          ) {
            continue;
          }

          for (const ssd of STORAGES) {
            if (ssd.interfaceType.includes('5.0') && mb.pcieGen < 5) continue;

            for (const cooler of compatibleCoolers) {
              const baseSubPrice =
                corePrice + ram.price + ssd.price + (cooler?.price ?? 0);

              if (
                baseSubPrice + cheapestAdequatePsu.price + minCasePrice > safeBudget &&
                cheapestValidBuild !== null
              ) {
                continue;
              }

              const validCases = CASES.filter((cs) => {
                if (!cs.supportedFormFactors.includes(mb.formFactor)) return false;
                if (gpu && gpu.lengthMm > cs.maxGpuLengthMm) return false;
                if (cooler) {
                  if (cooler.coolerType === 'Hava Soğutma' && cooler.heightMm > cs.maxCoolerHeightMm)
                    return false;
                  if (cooler.coolerType === 'Sıvı Soğutma' && cooler.radiatorMm > cs.maxRadiatorMm)
                    return false;
                }
                return true;
              }).sort((a, b) => a.price - b.price);

              if (validCases.length === 0) continue;

              // Check cheapest valid combination for fallback
              const minComboPrice = baseSubPrice + validCases[0].price + cheapestAdequatePsu.price;
              if (minComboPrice < cheapestValidPrice) {
                cheapestValidPrice = minComboPrice;
                cheapestValidBuild = {
                  cpu,
                  motherboard: mb,
                  ram,
                  gpu,
                  storage: ssd,
                  psu: cheapestAdequatePsu,
                  cooler,
                  case: validCases[0],
                };
              }

              if (minComboPrice > safeBudget) continue;

              // Pick top-scoring Case + PSU pair within remaining budget
              for (const pcCase of validCases) {
                const maxPsuBudget = safeBudget - baseSubPrice - pcCase.price;
                if (maxPsuBudget < cheapestAdequatePsu.price) break;

                // Pick highest-tier PSU that fits remaining budget (or at most 12% of total budget)
                const fittingPsus = adequatePsus.filter(
                  (p) => p.price <= maxPsuBudget && p.price <= safeBudget * 0.14
                );
                const psu =
                  fittingPsus.length > 0
                    ? fittingPsus[fittingPsus.length - 1]
                    : cheapestAdequatePsu;

                const totalPrice = baseSubPrice + pcCase.price + psu.price;
                if (totalPrice > safeBudget) continue;

                const gpuScore = gpu ? gpu.performanceScore : 10;
                const cpuScore = cpu.performanceScore;
                const balancePenalty =
                  usageProfile === 'gaming' && gpu ? Math.abs(gpuScore - cpuScore) * 0.25 : 0;
                const budgetUtilizationBonus = (totalPrice / safeBudget) * 14;

                const score =
                  cpuScore * w.cpu +
                  gpuScore * w.gpu +
                  ram.performanceScore * w.ram +
                  ssd.performanceScore * w.storage +
                  mb.performanceScore * w.mb +
                  (cooler ? cooler.performanceScore : 25) * w.cooler +
                  pcCase.performanceScore * w.case +
                  budgetUtilizationBonus -
                  balancePenalty;

                if (score > bestScore) {
                  bestScore = score;
                  bestBuild = {
                    cpu,
                    motherboard: mb,
                    ram,
                    gpu,
                    storage: ssd,
                    psu,
                    cooler,
                    case: pcCase,
                  };
                }
              }
            }
          }
        }
      }
    }
  }

  if (bestBuild) {
    return { build: bestBuild, overBudget: false };
  }

  return {
    build: cheapestValidBuild ?? EMPTY_BUILD,
    overBudget: true,
  };
}
