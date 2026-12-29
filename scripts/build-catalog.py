#!/usr/bin/env python3
"""Downloads yuhonas/free-exercise-db and compiles a compact Spanish offline catalog."""

from __future__ import annotations

import json
import re
import urllib.request
from pathlib import Path

SOURCE_URL = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json"
OUT_PATH = Path(__file__).resolve().parent.parent / "src" / "data" / "exercises.json"

MUSCLE_ES = {
    "abdominals": "Abdominales",
    "abductors": "Abductores",
    "adductors": "Aductores",
    "biceps": "Bíceps",
    "calves": "Gemelos",
    "chest": "Pecho",
    "forearms": "Antebrazos",
    "glutes": "Glúteos",
    "hamstrings": "Isquiotibiales",
    "lats": "Dorsales",
    "lower back": "Lumbar",
    "middle back": "Espalda Media",
    "neck": "Cuello",
    "quadriceps": "Cuádriceps",
    "shoulders": "Hombros",
    "traps": "Trapecio",
    "triceps": "Tríceps",
}

EQUIPMENT_ES = {
    "bands": "Bandas",
    "barbell": "Barra",
    "body only": "Peso Corporal",
    "cable": "Polea",
    "dumbbell": "Mancuernas",
    "e-z curl bar": "Barra Z",
    "exercise ball": "Fitball",
    "foam roll": "Rodillo",
    "kettlebells": "Kettlebell",
    "machine": "Máquina",
    "medicine ball": "Balón Medicinal",
    "other": "Otro",
}

CATEGORY_ES = {
    "cardio": "Cardio",
    "olympic weightlifting": "Halterofilia",
    "plyometrics": "Pliometría",
    "powerlifting": "Powerlifting",
    "strength": "Fuerza",
    "stretching": "Estiramiento",
    "strongman": "Strongman",
}

LEVEL_ES = {
    "beginner": "Principiante",
    "intermediate": "Intermedio",
    "expert": "Avanzado",
}

MECHANIC_ES = {
    "compound": "Compuesto",
    "isolation": "Aislamiento",
}

FORCE_ES = {
    "push": "Empuje",
    "pull": "Tirón",
    "static": "Isométrico",
}

# Curated core gym exercises: exact Spanish names + concise natural cues.
CURATED: dict[str, tuple[str, list[str]]] = {
    # Pecho
    "Barbell_Bench_Press_-_Medium_Grip": (
        "Press de Banca (Barra)",
        [
            "Túmbate en el banco con los ojos bajo la barra y los pies firmes en el suelo.",
            "Retrae escápulas, agarra la barra algo más ancho que los hombros y saca el rack.",
            "Baja controlado hasta tocar la parte media/baja del pecho manteniendo codos a ~45°.",
            "Empuja explosivo hacia arriba hasta bloquear sin perder la retracción escapular.",
        ],
    ),
    "Barbell_Incline_Bench_Press_-_Medium_Grip": (
        "Press Inclinado (Barra)",
        [
            "Ajusta el banco a 30–45° y apoya firme espalda y pies.",
            "Desengancha la barra y bájala controlada hacia la parte alta del pecho.",
            "Empuja en línea recta hasta extender los brazos sin despegar hombros del banco.",
        ],
    ),
    "Barbell_Decline_Bench_Press": (
        "Press Declinado (Barra)",
        [
            "Asegura los pies en el soporte declinado y agarra la barra con anchura media.",
            "Baja la barra de forma controlada hasta la parte inferior del pecho.",
            "Empuja hacia arriba manteniendo tensión en el pectoral hasta extender.",
        ],
    ),
    "Dumbbell_Bench_Press": (
        "Press de Banca (Mancuernas)",
        [
            "Túmbate con una mancuerna en cada mano apoyada sobre los muslos y súbelas al pecho.",
            "Baja las mancuernas con control abriendo ligeramente los codos hasta sentir estiramiento.",
            "Empuja hacia arriba acercando las mancuernas sin chocarlas y controla la bajada.",
        ],
    ),
    "Incline_Dumbbell_Press": (
        "Press Inclinado (Mancuernas)",
        [
            "Coloca el banco a 30° y sostén las mancuernas sobre el pecho superior.",
            "Baja de forma controlada hasta que las mancuernas queden a la altura de la clavícula.",
            "Empuja hacia arriba apretando el pectoral superior sin perder el arco lumbar natural.",
        ],
    ),
    "Dumbbell_Flyes": (
        "Aperturas con Mancuernas",
        [
            "Túmbate con las mancuernas sobre el pecho y una ligera flexión fija en los codos.",
            "Abre los brazos en arco hasta notar un estiramiento cómodo en el pecho.",
            "Cierra de nuevo imaginando abrazar un barril, apretando arriba un segundo.",
        ],
    ),
    "Incline_Dumbbell_Flyes": (
        "Aperturas Inclinadas (Mancuernas)",
        [
            "Banco a 30°, brazos arriba con codos semiflexionados fijos.",
            "Desciende abriendo los brazos en arco amplio y controlado.",
            "Junta las mancuernas sobre el pectoral superior manteniendo la tensión.",
        ],
    ),
    "Cable_Crossover": (
        "Cruces en Polea Alta",
        [
            "Coloca ambas poleas arriba, da un paso al frente y flexiona ligeramente el torso.",
            "Con codos semiflexionados, lleva las manos hacia abajo y al centro del pecho.",
            "Aprieta un segundo en la contracción y vuelve lento sintiendo el estiramiento.",
        ],
    ),
    "Butterfly": (
        "Peck Deck / Aperturas en Máquina",
        [
            "Ajusta el asiento para que los agarres queden a la altura media del pecho.",
            "Junta los brazos frente al pecho controlando el recorrido.",
            "Regresa despacio sin dejar que las placas choquen.",
        ],
    ),
    "Machine_Bench_Press": (
        "Press de Pecho en Máquina",
        [
            "Ajusta el asiento para alinear los agarres con la mitad del pecho.",
            "Empuja hasta casi extender los codos manteniendo escápulas apoyadas.",
            "Vuelve con control en 2–3 segundos.",
        ],
    ),
    "Dips_-_Chest_Version": (
        "Fondos en Paralelas (Pecho)",
        [
            "Agarra las paralelas e inclina el torso ligeramente hacia delante.",
            "Baja abriendo un poco los codos hasta que el hombro baje ligeramente del codo.",
            "Empuja fuerte hasta subir manteniendo la inclinación.",
        ],
    ),
    "Pushups": (
        "Flexiones (Push-Ups)",
        [
            "Manos algo más anchas que los hombros y cuerpo recto de cabeza a talones.",
            "Baja el pecho hasta casi rozar el suelo con el core firme.",
            "Empuja hasta extender completamente los brazos.",
        ],
    ),
    "Close-Grip_Barbell_Bench_Press": (
        "Press Banca Agarre Cerrado",
        [
            "Agarra la barra a la anchura de los hombros manteniendo muñecas rectas.",
            "Baja pegando los codos cerca del costado hacia el pecho inferior.",
            "Empuja enfocando la fuerza en tríceps y pecho interior.",
        ],
    ),
    # Espalda / Tirón
    "Pullups": (
        "Dominadas Pronas",
        [
            "Cuelga de la barra con agarre prono más ancho que los hombros.",
            "Tira de los codos hacia abajo y atrás hasta llevar la barbilla sobre la barra.",
            "Baja completamente controlado hasta extender los brazos.",
        ],
    ),
    "Chin-Up": (
        "Dominadas Supinas",
        [
            "Agarre supino (palmas hacia ti) a la anchura de los hombros.",
            "Activa escápulas y tira hasta pasar la barbilla por encima de la barra.",
            "Desciende despacio manteniendo tensión en dorsales y bíceps.",
        ],
    ),
    "Wide-Grip_Lat_Pulldown": (
        "Jalón al Pecho (Agarre Ancho)",
        [
            "Ajusta el soporte de muslos y agarra la barra amplia con palmas al frente.",
            "Inclina el torso levemente atrás y lleva la barra hacia la parte alta del pecho.",
            "Controla la subida sintiendo el estiramiento completo del dorsal.",
        ],
    ),
    "Close-Grip_Front_Lat_Pulldown": (
        "Jalón al Pecho (Agarre Cerrado)",
        [
            "Usa agarre estrecho o triángulo V y fija bien las rodillas.",
            "Tira hacia la parte media del pecho manteniendo codos pegados al cuerpo.",
            "Regresa lento hasta estirar completamente los brazos arriba.",
        ],
    ),
    "Bent_Over_Barbell_Row": (
        "Remo con Barra Inclinado",
        [
            "Con pies al ancho de hombros, inclina el torso ~45° manteniendo espalda neutra.",
            "Tira de la barra hacia el ombligo/abdomen bajo juntando escápulas.",
            "Baja con control sin redondear la zona lumbar.",
        ],
    ),
    "One-Arm_Dumbbell_Row": (
        "Remo Unilateral con Mancuerna",
        [
            "Apoya mano y rodilla en un banco con espalda completamente plana.",
            "Tira de la mancuerna hacia la cadera pegando el codo al torso.",
            "Baja despacio estirando el dorsal sin rotar la columna.",
        ],
    ),
    "Seated_Cable_Rows": (
        "Remo en Polea Baja (Sentado)",
        [
            "Siéntate con rodillas semiflexionadas, pecho alto y espalda recta.",
            "Tira del agarre hacia el abdomen llevando los codos hacia atrás.",
            "Aprieta escápulas un instante y vuelve controlado sin balancear.",
        ],
    ),
    "T-Bar_Row_with_Handle": (
        "Remo en T",
        [
            "Coloca los pies firmes sobre la plataforma y flexiona caderas con espalda neutra.",
            "Tira del agarre hacia el pecho bajo apretando la espalda media.",
            "Desciende con control hasta estirar los dorsales.",
        ],
    ),
    "Face_Pull": (
        "Face Pull en Polea",
        [
            "Polea a la altura de la cara con cuerda y agarre neutro.",
            "Tira hacia la frente separando la cuerda y rotando externamente los hombros.",
            "Mantén la contracción un segundo y regresa despacio.",
        ],
    ),
    "Straight-Arm_Pulldown": (
        "Pullover en Polea Alta (Brazos Rectos)",
        [
            "De pie frente a la polea alta, torso levemente inclinado y codos semiflexionados.",
            "Baja la barra en arco hacia los muslos activando únicamente el dorsal.",
            "Sube despacio hasta estirar dorsal sin flexionar los codos.",
        ],
    ),
    "Barbell_Shrug": (
        "Encogimientos con Barra (Trapecio)",
        [
            "De pie sosteniendo la barra frente a los muslos con brazos extendidos.",
            "Eleva los hombros verticalmente hacia las orejas sin rotarlos.",
            "Sostén un segundo arriba y baja lento.",
        ],
    ),
    "Dumbbell_Shrug": (
        "Encogimientos con Mancuernas",
        [
            "Sujeta dos mancuernas pesadas a los lados del cuerpo.",
            "Encoge los hombros recto hacia arriba apretando trapecios.",
            "Desciende con control evitando impulsos.",
        ],
    ),
    "Hyperextensions_Back_Extensions": (
        "Hiperextensiones Lumbares",
        [
            "Ajusta el banco para que la cadera quede libre justo encima del apoyo.",
            "Baja flexionando la cadera manteniendo espalda recta.",
            "Sube apretando glúteos e isquios hasta alinear el torso.",
        ],
    ),
    # Pierna / Glúteo
    "Barbell_Squat": (
        "Sentadilla Trasera (Barra)",
        [
            "Apoya la barra sobre trapecios, pies a la anchura de hombros y puntas algo afuera.",
            "Respira hondo, activa el core y baja rompiendo caderas y rodillas a la vez.",
            "Desciende hasta al menos paralelo manteniendo talones pegados al suelo.",
            "Empuja fuerte contra el suelo hasta subir sin colapsar las rodillas.",
        ],
    ),
    "Barbell_Full_Squat": (
        "Sentadilla Profunda (Barra)",
        [
            "Posición firme con barra en trapecios y torso compacto.",
            "Baja controlado hasta la máxima profundidad con espalda neutra.",
            "Empuja vertical manteniendo el pecho erguido.",
        ],
    ),
    "Front_Barbell_Squat": (
        "Sentadilla Frontal (Barra)",
        [
            "Apoya la barra sobre deltoides frontales con codos bien altos.",
            "Baja manteniendo el torso lo más vertical posible.",
            "Sube empujando con cuádriceps sin dejar caer los codos.",
        ],
    ),
    "Leg_Press": (
        "Prensa de Piernas",
        [
            "Coloca los pies al ancho de hombros en el centro de la plataforma.",
            "Libera los seguros y baja controlado hasta unos 90° sin despegar el sacro.",
            "Empuja sin llegar a bloquear completamente las rodillas.",
        ],
    ),
    "Hack_Squat": (
        "Sentadilla Hack en Máquina",
        [
            "Espalda firme contra el respaldo y hombros bajo las almohadillas.",
            "Baja profundo manteniendo rodillas alineadas con la punta del pie.",
            "Empuja fuerte hacia arriba sin bloquear.",
        ],
    ),
    "Leg_Extensions": (
        "Extensión de Cuádriceps (Máquina)",
        [
            "Alinea el eje de la máquina con tus rodillas y apoya bien la espalda.",
            "Extiende las piernas por completo y aprieta cuádriceps un segundo.",
            "Baja despacio en 2–3 segundos controlando el peso.",
        ],
    ),
    "Lying_Leg_Curls": (
        "Curl Femoral Tumbado",
        [
            "Túmbate boca abajo con el rodillo justo encima de los talones.",
            "Flexiona las rodillas llevando el rodillo hacia los glúteos sin levantar cadera.",
            "Regresa controlado sin soltar tensión.",
        ],
    ),
    "Seated_Leg_Curl": (
        "Curl Femoral Sentado",
        [
            "Ajusta la almohadilla superior firme sobre los muslos.",
            "Flexiona llevando los talones debajo del asiento apretando isquios.",
            "Extiende despacio sintiendo el estiramiento completo.",
        ],
    ),
    "Barbell_Deadlift": (
        "Peso Muerto Convencional",
        [
            "Pies al ancho de caderas, barra sobre la mitad del pie y agarre firme.",
            "Hunde la cadera ligeramente, pecho alto y activa dorsales antes de tirar.",
            "Empuja el suelo con las piernas manteniendo la barra pegada a las espinillas.",
            "Bloquea apretando glúteos (sin hiperextender) y baja controlado.",
        ],
    ),
    "Romanian_Deadlift": (
        "Peso Muerto Rumano (Barra)",
        [
            "Empieza de pie con la barra pegada a los muslos y rodillas semiflexionadas fijas.",
            "Empuja la cadera hacia atrás bajando la barra pegada a las piernas.",
            "Cuando notes máximo estiramiento en isquios (bajo rodillas), empuja cadera al frente.",
        ],
    ),
    "Stiff-Legged_Dumbbell_Deadlift": (
        "Peso Muerto Rumano (Mancuernas)",
        [
            "Mancuernas pegadas a los muslos, espalda recta y escápulas firmes.",
            "Desplaza la cadera atrás bajando hasta media espinilla.",
            "Sube apretando glúteos e isquiotibiales.",
        ],
    ),
    "Sumo_Deadlift": (
        "Peso Muerto Sumo",
        [
            "Postura amplia con puntas hacia fuera y agarre dentro de las rodillas.",
            "Pecho alto, caderas cerca de la barra y rodillas hacia fuera.",
            "Empuja el suelo separándolo con los pies y sube pegando la barra al cuerpo.",
        ],
    ),
    "Barbell_Hip_Thrust": (
        "Hip Thrust con Barra",
        [
            "Apoya la parte baja de las escápulas en el banco con barra acolchada en cadera.",
            "Pies firmes para que las tibias queden verticales arriba.",
            "Empuja con los talones apretando fuerte los glúteos 1 segundo arriba.",
        ],
    ),
    "Dumbbell_Lunges": (
        "Zancadas con Mancuernas",
        [
            "Sostén mancuernas a los lados y da un paso largo hacia delante.",
            "Baja vertical hasta que la rodilla trasera casi toque el suelo.",
            "Empuja con la pierna delantera para volver y alterna.",
        ],
    ),
    "Standing_Calf_Raises": (
        "Elevación de Gemelos de Pie",
        [
            "Punta de los pies en el borde con hombros bajo las almohadillas.",
            "Baja el talón al máximo haciendo pausa de 1 segundo en estiramiento.",
            "Sube todo lo posible sobre las puntas apretando gemelos.",
        ],
    ),
    "Seated_Calf_Raise": (
        "Elevación de Gemelos Sentado",
        [
            "Rodillas bajo el soporte y puntas apoyadas en el escalón.",
            "Desciende lento hasta estirar completamente el sóleo.",
            "Impulsa arriba apretando un segundo.",
        ],
    ),
    "Thigh_Adductor": (
        "Aductores en Máquina",
        [
            "Siéntate con espalda apoyada y muslos internos contra las almohadillas.",
            "Cierra las piernas con control apretando en el centro.",
            "Abre despacio sintiendo el estiramiento.",
        ],
    ),
    "Thigh_Abductor": (
        "Abductores en Máquina",
        [
            "Apoya el exterior de las rodillas en los soportes.",
            "Separa las piernas apretando glúteo medio al final.",
            "Regresa controlado sin soltar la carga.",
        ],
    ),
    "Goblet_Squat": (
        "Sentadilla Goblet",
        [
            "Sujeta una mancuerna o kettlebell pegada al pecho.",
            "Baja profundo con codos entre las rodillas y torso erguido.",
            "Sube empujando desde el talón y planta media.",
        ],
    ),
    # Hombros
    "Barbell_Shoulder_Press": (
        "Press Militar (Barra de Pie)",
        [
            "Sujeta la barra sobre los hombros con codos algo adelantados y glúteos apretados.",
            "Empuja vertical cerca de la cara metiendo ligeramente la cabeza al pasar.",
            "Baja controlado hasta la clavícula sin arquear la lumbar.",
        ],
    ),
    "Standing_Military_Press": (
        "Press Militar Estricto",
        [
            "De pie, core y glúteos contraídos, agarre algo más ancho que hombros.",
            "Presiona la barra en línea vertical hasta bloquear arriba.",
            "Desciende despacio hasta el pecho superior.",
        ],
    ),
    "Dumbbell_Shoulder_Press": (
        "Press de Hombros (Mancuernas)",
        [
            "Sentado con respaldo, mancuernas a la altura de las orejas.",
            "Empuja hacia arriba hasta casi extender sin chocar mancuernas.",
            "Baja controlado hasta la línea de las orejas.",
        ],
    ),
    "Seated_Dumbbell_Press": (
        "Press de Hombro Sentado (Mancuernas)",
        [
            "Respaldo casi vertical (75–85°), pies bien firmes.",
            "Presiona en arco suave hacia arriba manteniendo tensión.",
            "Baja con control sin golpear hombros.",
        ],
    ),
    "Arnold_Dumbbell_Press": (
        "Press Arnold (Mancuernas)",
        [
            "Empieza con las mancuernas frente a la cara y palmas mirando hacia ti.",
            "Sube mientras rotas las muñecas para acabar con palmas al frente.",
            "Desciende invirtiendo la rotación con control.",
        ],
    ),
    "Side_Lateral_Raise": (
        "Elevaciones Laterales (Mancuernas)",
        [
            "De pie con torso levemente inclinado y codos semiflexionados.",
            "Eleva los brazos hacia los lados hasta la altura de los hombros.",
            "Baja despacio en 2–3 segundos evitando impulsarte con la cadera.",
        ],
    ),
    "Cable_Lateral_Raise": (
        "Elevaciones Laterales en Polea",
        [
            "Polea baja al lado contrario; agarra la manija cruzando frente al cuerpo.",
            "Eleva lateralmente manteniendo tensión constante desde el inicio.",
            "Controla la bajada sin que la placa toque.",
        ],
    ),
    "Front_Dumbbell_Raise": (
        "Elevaciones Frontales (Mancuernas)",
        [
            "Sostén mancuernas frente a los muslos.",
            "Eleva uno o ambos brazos hasta la altura de los ojos.",
            "Desciende controlado sin balancear la espalda.",
        ],
    ),
    "Seated_Bent-Over_Rear_Delt_Raise": (
        "Pájaros / Deltoides Posterior",
        [
            "Sentado e inclinado casi paralelo al suelo con mancuernas bajo las piernas.",
            "Abre los brazos hacia fuera apretando la parte trasera del hombro.",
            "Baja despacio manteniendo el torso fijo.",
        ],
    ),
    "Reverse_Machine_Flyes": (
        "Pájaros en Máquina (Peck Deck Inverso)",
        [
            "Siéntate mirando al respaldo y agarra las asas a la altura de los hombros.",
            "Abre hacia atrás concentrando el trabajo en deltoides posterior.",
            "Regresa con control sin encoger trapecios.",
        ],
    ),
    "Upright_Barbell_Row": (
        "Remo al Mentón (Barra)",
        [
            "Agarra la barra al ancho de hombros frente a los muslos.",
            "Eleva los codos hacia arriba y afuera llevando la barra pegada al pecho.",
            "Baja lento manteniendo control total.",
        ],
    ),
    # Brazos - Bíceps
    "Barbell_Curl": (
        "Curl de Bíceps (Barra)",
        [
            "De pie, codos pegados a los costados y agarre supino al ancho de hombros.",
            "Flexiona los codos subiendo la barra sin balancear la cadera.",
            "Aprieta arriba un segundo y baja en 2–3 segundos.",
        ],
    ),
    "EZ-Bar_Curl": (
        "Curl de Bíceps (Barra Z)",
        [
            "Sujeta la barra Z en el ángulo cómodo para tus muñecas.",
            "Sube manteniendo los codos fijos junto al torso.",
            "Desciende controlado hasta casi extender.",
        ],
    ),
    "Dumbbell_Bicep_Curl": (
        "Curl de Bíceps (Mancuernas)",
        [
            "Sostén mancuernas a los lados con codos quietos.",
            "Flexiona rotando la muñeca (supinación) hasta apretar el bíceps.",
            "Baja despacio volviendo a posición neutra.",
        ],
    ),
    "Alternate_Hammer_Curl": (
        "Curl Martillo Alterno (Mancuernas)",
        [
            "Palmas enfrentadas (agarre neutro) durante todo el movimiento.",
            "Flexiona un brazo cada vez sin mover el hombro.",
            "Controla la bajada para trabajar braquial y antebrazo.",
        ],
    ),
    "Incline_Dumbbell_Curl": (
        "Curl Inclinado (Mancuernas)",
        [
            "Banco a 45°, brazos colgados verticalmente detrás del torso.",
            "Flexiona sin adelantar los codos para maximizar el estiramiento.",
            "Baja lento hasta extender completamente.",
        ],
    ),
    "Preacher_Curl": (
        "Curl en Banco Scott (Barra Z)",
        [
            "Apoya axilas y brazos completos sobre el pupitre.",
            "Flexiona apretando arriba sin despegar los codos.",
            "Desciende lento sin golpear en extensión total.",
        ],
    ),
    "Concentration_Curls": (
        "Curl Concentrado",
        [
            "Sentado, apoya el codo en la cara interna del muslo.",
            "Sube la mancuerna apretando el bíceps al máximo.",
            "Baja despacio manteniendo control absoluto.",
        ],
    ),
    "Cable_Hammer_Curls_-_Rope_Attachment": (
        "Curl Martillo en Polea (Cuerda)",
        [
            "Polea baja con cuerda, agarre neutro y codos pegados al cuerpo.",
            "Flexiona manteniendo la cuerda firme y tensión continua.",
            "Baja lento hasta estirar el bíceps.",
        ],
    ),
    # Brazos - Tríceps
    "Triceps_Pushdown": (
        "Extensión de Tríceps en Polea (Barra)",
        [
            "Codos pegados a los costados frente a la polea alta.",
            "Extiende hacia abajo hasta bloquear suavemente los brazos.",
            "Vuelve despacio hasta 90° sin mover los hombros.",
        ],
    ),
    "Triceps_Pushdown_-_Rope_Attachment": (
        "Extensión de Tríceps en Polea (Cuerda)",
        [
            "Agarra la cuerda en polea alta y fija los codos junto al cuerpo.",
            "Extiende abajo separando ligeramente los extremos al final.",
            "Controla la subida sintiendo el estiramiento.",
        ],
    ),
    "EZ-Bar_Skullcrusher": (
        "Press Francés (Barra Z)",
        [
            "Túmbate en banco sosteniendo la barra Z sobre el pecho/hombros.",
            "Flexiona solo los codos bajando la barra hacia la frente o detrás de la cabeza.",
            "Extiende de nuevo manteniendo codos estables.",
        ],
    ),
    "Dumbbell_One-Arm_Triceps_Extension": (
        "Extensión de Tríceps sobre Cabeza (1 Mano)",
        [
            "Sostén la mancuerna por encima de la cabeza con codo apuntando al techo.",
            "Flexiona bajando la mancuerna detrás de la nuca.",
            "Extiende hacia arriba apretando el tríceps.",
        ],
    ),
    "Triceps_Overhead_Extension_with_Rope": (
        "Extensión sobre Cabeza en Polea (Cuerda)",
        [
            "De espaldas a la polea, torso algo inclinado y brazos sobre la cabeza.",
            "Extiende al frente manteniendo los codos fijos.",
            "Regresa controlado buscando estiramiento largo.",
        ],
    ),
    "Dips_-_Triceps_Version": (
        "Fondos en Paralelas (Tríceps)",
        [
            "Torso lo más vertical posible con codos pegados al cuerpo.",
            "Baja controlado hasta ~90° en los codos.",
            "Empuja fuerte hasta extender.",
        ],
    ),
    "Bench_Dips": (
        "Fondos en Banco (Tríceps)",
        [
            "Manos apoyadas detrás en un banco con piernas estiradas o dobladas.",
            "Baja vertical con codos apuntando atrás.",
            "Empuja hasta extender sin hundir hombros.",
        ],
    ),
    # Core
    "Plank": (
        "Plancha Abdominal",
        [
            "Apoya antebrazos y puntas de pies formando una línea recta.",
            "Aprieta glúteos y abdomen evitando que la cadera caiga.",
            "Respira corto y controlado durante todo el tiempo.",
        ],
    ),
    "Crunches": (
        "Crunch Abdominal",
        [
            "Túmbate boca arriba con rodillas flexionadas.",
            "Enrosca la columna despegando escápulas del suelo sin tirar del cuello.",
            "Baja controlado manteniendo tensión abdominal.",
        ],
    ),
    "Hanging_Leg_Raise": (
        "Elevación de Piernas Colgado",
        [
            "Cuelga firme de la barra evitando balancearte.",
            "Sube piernas o rodillas haciendo retroversión pélvica arriba.",
            "Desciende despacio con control.",
        ],
    ),
    "Cable_Crunch": (
        "Crunch en Polea Alta",
        [
            "De rodillas frente a la polea con cuerda junto a la cabeza.",
            "Flexiona la columna acercando codos hacia las rodillas (no solo cadera).",
            "Vuelve lento estirando el abdomen.",
        ],
    ),
    "Ab_Roller": (
        "Rueda Abdominal (Ab Wheel)",
        [
            "De rodillas, agarra la rueda con abdomen apretado y espalda ligeramente redonda.",
            "Rueda hacia delante controlado hasta donde mantengas la lumbar segura.",
            "Regresa apretando fuerte el core.",
        ],
    ),
    "Russian_Twist": (
        "Giros Rusos",
        [
            "Sentado, torso inclinado ~45° y pies apoyados o elevados.",
            "Rota el torso llevando el peso de un lado al otro con control.",
            "Evita mover solo los brazos.",
        ],
    ),
    "Side_Bridge": (
        "Plancha Lateral",
        [
            "Apoya un antebrazo y el lateral de los pies en línea recta.",
            "Mantén la cadera elevada apretando el oblicuo.",
            "Aguanta el tiempo objetivo y cambia de lado.",
        ],
    ),
    "Decline_Crunch": (
        "Crunch Declinado",
        [
            "Engancha los pies en el banco declinado.",
            "Sube enrollando el abdomen superior hacia las rodillas.",
            "Baja despacio sin relajar del todo.",
        ],
    ),
    "Reverse_Crunch": (
        "Crunch Inverso",
        [
            "Túmbate con piernas flexionadas a 90°.",
            "Despega la pelvis del suelo llevando rodillas hacia el pecho.",
            "Baja vértebra a vértebra con control.",
        ],
    ),
}

# Ordered phrase replacements for clean Spanish naming of the remaining exercises.
PHRASE_REPLACEMENTS = [
    ("Lying", "Tumbado"),
    ("Seated", "Sentado"),
    ("Standing", "De Pie"),
    ("Incline", "Inclinado"),
    ("Decline", "Declinado"),
    ("Bent Over", "Inclinado"),
    ("Bent-Over", "Inclinado"),
    ("One-Arm", "a Una Mano"),
    ("Single-Arm", "a Una Mano"),
    ("Single Arm", "a Una Mano"),
    ("One Arm", "a Una Mano"),
    ("One-Leg", "a Una Pierna"),
    ("Single-Leg", "a Una Pierna"),
    ("Alternating", "Alterno"),
    ("Alternate", "Alterno"),
    ("Close-Grip", "Agarre Cerrado"),
    ("Wide-Grip", "Agarre Ancho"),
    ("Reverse-Grip", "Agarre Inverso"),
    ("Underhand", "Agarre Supino"),
    ("Overhand", "Agarre Prono"),
    ("Neutral-Grip", "Agarre Neutro"),
    ("Behind-the-Back", "por Detrás"),
    ("Overhead", "Sobre Cabeza"),
    ("Front", "Frontal"),
    ("Side", "Lateral"),
    ("Lateral", "Lateral"),
    ("Rear", "Posterior"),
    ("Reverse", "Inverso"),
    ("Low", "Bajo"),
    ("High", "Alto"),
    ("Bench Press", "Press de Banca"),
    ("Shoulder Press", "Press de Hombros"),
    ("Chest Press", "Press de Pecho"),
    ("Military Press", "Press Militar"),
    ("Leg Press", "Prensa de Piernas"),
    ("Lat Pulldown", "Jalón al Pecho"),
    ("Pulldown", "Jalón"),
    ("Pushdown", "Extensión en Polea"),
    ("Pullup", "Dominada"),
    ("Pull-Up", "Dominada"),
    ("Chin-Up", "Dominada Supina"),
    ("Pushup", "Flexión"),
    ("Push-Up", "Flexión"),
    ("Squat", "Sentadilla"),
    ("Deadlift", "Peso Muerto"),
    ("Romanian", "Rumano"),
    ("Stiff-Legged", "Piernas Rígidas"),
    ("Lunge", "Zancada"),
    ("Lunges", "Zancadas"),
    ("Step-Up", "Subida a Cajón"),
    ("Calf Raise", "Elevación de Gemelos"),
    ("Calf Raises", "Elevación de Gemelos"),
    ("Leg Extension", "Extensión de Pierna"),
    ("Leg Extensions", "Extensión de Piernas"),
    ("Leg Curl", "Curl Femoral"),
    ("Leg Curls", "Curl Femoral"),
    ("Hip Thrust", "Hip Thrust"),
    ("Glute Bridge", "Puente de Glúteo"),
    ("Hammer Curl", "Curl Martillo"),
    ("Bicep Curl", "Curl de Bíceps"),
    ("Preacher Curl", "Curl Scott"),
    ("Concentration Curl", "Curl Concentrado"),
    ("Wrist Curl", "Curl de Muñeca"),
    ("Barbell", "con Barra"),
    ("Dumbbell", "con Mancuernas"),
    ("Dumbbells", "con Mancuernas"),
    ("EZ-Bar", "con Barra Z"),
    ("Kettlebell", "con Kettlebell"),
    ("Cable", "en Polea"),
    ("Machine", "en Máquina"),
    ("Smith Machine", "en Multipower"),
    ("Band", "con Banda"),
    ("Exercise Ball", "en Fitball"),
    ("Medicine Ball", "con Balón Medicinal"),
    ("Flyes", "Aperturas"),
    ("Fly", "Apertura"),
    ("Row", "Remo"),
    ("Rows", "Remo"),
    ("Raise", "Elevación"),
    ("Raises", "Elevaciones"),
    ("Shrug", "Encogimientos"),
    ("Shrugs", "Encogimientos"),
    ("Extension", "Extensión"),
    ("Extensions", "Extensiones"),
    ("Curl", "Curl"),
    ("Curls", "Curl"),
    ("Kickback", "Patada"),
    ("Dip", "Fondo"),
    ("Dips", "Fondos"),
    ("Crunch", "Crunch"),
    ("Sit-Up", "Abdominales"),
    ("Plank", "Plancha"),
    ("Twist", "Giro"),
    ("Stretch", "Estiramiento"),
    ("Press", "Press"),
    ("Pullover", "Pullover"),
    ("Face Pull", "Face Pull"),
    ("Skullcrusher", "Press Francés"),
    ("Clean", "Cargada"),
    ("Snatch", "Arrancada"),
    ("Jerk", "Envión"),
    ("Swing", "Balanceo"),
    ("Hanging", "Colgado"),
    ("Weighted", "Lastrado"),
    ("Bodyweight", "Peso Corporal"),
]


def auto_name_es(name_en: str) -> str:
    result = name_en
    # Protect hyphens inside parentheses or punctuation nicely
    for en, es in PHRASE_REPLACEMENTS:
        pattern = re.compile(rf"\b{re.escape(en)}\b", re.IGNORECASE)
        result = pattern.sub(es, result)
    # Clean duplicate words like "con con" or extra spaces
    result = re.sub(r"\s+", " ", result).strip()
    result = re.sub(r"\bwith\s+con\b", "con", result, flags=re.IGNORECASE)
    result = re.sub(r"\bwith\s+en\b", "en", result, flags=re.IGNORECASE)
    result = re.sub(r"\bwith\b", "con", result, flags=re.IGNORECASE)
    result = re.sub(r"\bon\b", "en", result, flags=re.IGNORECASE)
    result = re.sub(r"\bcon\s+con\b", "con", result, flags=re.IGNORECASE)
    result = re.sub(r"\ben\s+en\b", "en", result, flags=re.IGNORECASE)
    result = re.sub(r"\s+", " ", result).strip()
    if result and result[0].islower():
        result = result[0].upper() + result[1:]
    return result


def build_generic_instructions_es(primary_es: list[str], equipment_es: str | None) -> list[str]:
    muscle_txt = ", ".join(primary_es) if primary_es else "músculos objetivo"
    eq_txt = f" ({equipment_es.lower()})" if equipment_es else ""
    return [
        f"Prepárate en la posición inicial{eq_txt} con postura estable y core activo.",
        f"Ejecuta el recorrido controlado enfocando la tensión en: {muscle_txt}.",
        "Haz una breve pausa en la contracción y vuelve lento a la posición inicial.",
    ]


def main() -> None:
    print(f"Downloading {SOURCE_URL} ...")
    with urllib.request.urlopen(SOURCE_URL, timeout=30) as resp:
        raw_items = json.loads(resp.read().decode("utf-8"))

    catalog = []
    curated_hits = 0

    for item in raw_items:
        ex_id = item["id"]
        name_en = item["name"]
        primary_es = [MUSCLE_ES.get(m, m.title()) for m in item.get("primaryMuscles", [])]
        secondary_es = [MUSCLE_ES.get(m, m.title()) for m in item.get("secondaryMuscles", [])]
        equipment_raw = item.get("equipment")
        equipment_es = EQUIPMENT_ES.get(equipment_raw, equipment_raw.title()) if equipment_raw else "Otro"
        category_raw = item.get("category")
        category_es = CATEGORY_ES.get(category_raw, category_raw.title()) if category_raw else "Fuerza"
        level_raw = item.get("level")
        level_es = LEVEL_ES.get(level_raw, level_raw.title()) if level_raw else "Intermedio"
        mechanic_raw = item.get("mechanic")
        mechanic_es = MECHANIC_ES.get(mechanic_raw, mechanic_raw.title()) if mechanic_raw else None
        force_raw = item.get("force")
        force_es = FORCE_ES.get(force_raw, force_raw.title()) if force_raw else None

        if ex_id in CURATED:
            name_es, instructions_es = CURATED[ex_id]
            curated_hits += 1
        else:
            name_es = auto_name_es(name_en)
            instructions_es = build_generic_instructions_es(primary_es, equipment_es)

        catalog.append(
            {
                "id": ex_id,
                "nameEs": name_es,
                "nameEn": name_en,
                "primaryMuscles": primary_es,
                "secondaryMuscles": secondary_es,
                "equipment": equipment_es,
                "category": category_es,
                "level": level_es,
                "mechanic": mechanic_es,
                "force": force_es,
                "images": item.get("images", []),
                "instructionsEs": instructions_es,
                "instructionsEn": item.get("instructions", []),
                "curated": ex_id in CURATED,
            }
        )

    # Sort curated core exercises first, then alphabetical by Spanish name.
    catalog.sort(key=lambda x: (0 if x["curated"] else 1, x["nameEs"].lower()))

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(catalog, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    size_kb = OUT_PATH.stat().st_size / 1024
    print(f"Wrote {len(catalog)} exercises ({curated_hits} curated ES) to {OUT_PATH} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
