// Indicadores do Banco Mundial (CC BY 4.0): grupo, código da série, unidade e casas decimais. Os nomes estão em i18n (in.<chave>).
// Unidades: '' número, '%' por cento, '$' dólares, 't' toneladas por pessoa, 'a' anos, 'k' por quilômetro quadrado, 'm' por mil, 'h' por 100 mil.
export const IND = {
  pop: ['povo', 'SP.POP.TOTL', '', 0], cresce: ['povo', 'SP.POP.GROW', '%', 1], dens: ['povo', 'EN.POP.DNST', 'k', 0], vida: ['povo', 'SP.DYN.LE00.IN', 'a', 1], infantil: ['povo', 'SP.DYN.IMRT.IN', 'm', 1], filhos: ['povo', 'SP.DYN.TFRT.IN', '', 2], idosos: ['povo', 'SP.POP.65UP.TO.ZS', '%', 1], urbana: ['povo', 'SP.URB.TOTL.IN.ZS', '%', 0],
  pib: ['eco', 'NY.GDP.MKTP.CD', '$', 0], pc: ['eco', 'NY.GDP.PCAP.CD', '$', 0], ppp: ['eco', 'NY.GDP.PCAP.PP.CD', '$', 0], pibc: ['eco', 'NY.GDP.MKTP.KD.ZG', '%', 1], infl: ['eco', 'FP.CPI.TOTL.ZG', '%', 1], desemp: ['eco', 'SL.UEM.TOTL.ZS', '%', 1], divida: ['eco', 'GC.DOD.TOTL.GD.ZS', '%', 0], exporta: ['eco', 'NE.EXP.GNFS.ZS', '%', 0],
  gini: ['soc', 'SI.POV.GINI', '', 1], homic: ['soc', 'VC.IHR.PSRC.P5', 'h', 1], educ: ['soc', 'SE.XPD.TOTL.GD.ZS', '%', 1], saude: ['soc', 'SH.XPD.CHEX.GD.ZS', '%', 1], medicos: ['soc', 'SH.MED.PHYS.ZS', 'm', 1], alfab: ['soc', 'SE.ADT.LITR.ZS', '%', 0], internet: ['soc', 'IT.NET.USER.ZS', '%', 0], luz: ['soc', 'EG.ELC.ACCS.ZS', '%', 0], mulheres: ['soc', 'SG.GEN.PARL.ZS', '%', 0],
  co2: ['amb', 'EN.GHG.CO2.PC.CE.AR5', 't', 1], renov: ['amb', 'EG.FEC.RNEW.ZS', '%', 0], floresta: ['amb', 'AG.LND.FRST.ZS', '%', 0],
};
