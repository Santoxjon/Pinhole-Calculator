import type { Translation } from './types';

export const es: Translation = {
  title: 'Estenopeica',
  subtitle: 'Calculadora de exposición',
  camera: 'Tu cámara estenopeica',
  paper: 'Papel ISO 6',
  cameraAperture: 'Diafragma: número f',
  cameraHelp: 'Introduce el número f de tu estenopeica, por ejemplo 180.',
  pinholeCalculate: 'Calcula tu número f',
  pinholeDiameter: 'Diámetro del orificio (mm)',
  pinholeDistance: 'Distancia del orificio al papel (mm)',
  pinholeDistanceRange: 'Introduce una distancia entre 30 y 300 mm.',
  pinholeEquation: 'Número f = distancia al papel ÷ diámetro del orificio',
  backButton: 'Volver',
  continueButton: 'Continuar',
  meter: 'Lectura del fotómetro',
  easy: 'Fácil',
  advanced: 'Avanzado',
  shadows: 'Sombras',
  highlights: 'Luces',
  balance: 'Prioridad de exposición',
  sharedMeterTitle: 'ISO y diafragma compartidos',
  sharedMeterDescription:
    'En modo Avanzado, ambas lecturas usan el mismo ISO y diafragma para que solo varíe la velocidad entre sombras y luces. Cambia el ISO y el diafragma en Sombras para actualizar las dos lecturas.',
  equalReadings:
    'En modo Avanzado, las velocidades de sombras y luces deben ser distintas. Si son iguales, usa el modo Fácil.',
  readingOrder:
    'La lectura de las luces debe dar una exposición más corta que la de las sombras. Revisa ambas lecturas.',
  formulaAdvanced:
    'En modo avanzado, calculamos un tiempo para cada lectura y los combinamos por pasos de exposición. El punto medio queda a la misma distancia de ambos en EV.',
  description:
    'Introduce los ajustes que dan una exposición correcta en tu fotómetro o cámara.',
  meterExample: 'Por ejemplo: ISO 100, f/16, 1/60.',
  iso: 'ISO',
  aperture: 'Apertura f',
  shutter: 'Velocidad',
  shutterShort: 'Velocidad',
  result: 'TIEMPO DE EXPOSICIÓN',
  formulaTitle: 'Calcular la exposición',
  formulaAdvancedTitle: 'Combinar las exposiciones',
  formulaIntro:
    'Convertimos la lectura del fotómetro en una exposición equivalente para tu cámara estenopeica, usando papel ISO 6.',
  formulaLegendTime: 'tiempo de exposición',
  formulaLegendMeterTime: 'tiempo medido',
  formulaLegendPinhole: 'f estenopeica',
  formulaLegendMeterAperture: 'f medido',
  formulaLegendMeterIso: 'ISO medido',
  formulaLegendPaperIso: 'ISO 6 papel',
  formulaEquation:
    'Tiempo = tiempo medido × (número f estenopeico ÷ número f medido)² × (ISO medido ÷ 6)',
  formulaExplanation:
    'El tiempo medido se expresa en segundos: 1/60 significa 1 ÷ 60 segundos. La relación entre aperturas se eleva al cuadrado porque la cantidad de luz depende del área del orificio. La relación entre valores ISO compensa la menor sensibilidad del papel.',
  seconds: 'segundos',
  shortExposureWarning:
    'El tiempo de exposición no es óptimo para una cámara estenopeica. Hay demasiada luz. El orificio debe quedar abierto durante tan poco tiempo que te costará destaparlo y volver a taparlo lo bastante rápido.',
  secondUnit: 's',
  minuteUnit: 'min',
  hourUnit: 'h',
  fillInputs: 'Rellena los campos para obtener el tiempo de exposición.',
  apertureRange: 'Introduce una apertura del fotómetro entre 1 y 32.',
  pinholeRange: 'Introduce un número f de al menos 0,01.',
  range: 'Estos ajustes superan el rango de cálculo.',
  changeLanguage: 'Cambiar idioma',
  chooseLanguage: 'Elige tu idioma',
  close: 'Cerrar',
  meta: 'Una calculadora de exposición sencilla para fotografía estenopeica con papel ISO 6.',
  footerAuthor: 'Creado por Jon Santos',
};
