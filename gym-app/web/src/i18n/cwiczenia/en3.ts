import type { CwiczenieEn } from './typy';

export const cwiczenia: Record<string, CwiczenieEn> = {
  'sumo-deadlift': {
    name: 'Sumo Deadlift',
    content: {
      steps: [
        'Take a wide stance, feet clearly wider than your shoulders, toes turned out at about 30–45°.',
        'Step in so the bar is over your midfoot and grip it narrow, arms hanging straight down between your knees.',
        'Push your knees out in line with your feet, lower your hips, straighten your back and engage your lats.',
        'Take a deep breath into your belly, brace your core and push the floor away with your legs, keeping the bar close to your body.',
        'At the top, finish the movement by extending your hips and squeezing your glutes, without leaning your torso back.',
        'Lower the bar under control, first pushing your hips back, then bending your knees, and exhale once the bar is down.',
      ],
      mistakes: [
        'Knees caving in — overloads the knee joints and takes power away from the glutes.',
        'Rounding your back as the bar leaves the floor — increases the load on the lower back.',
        'Jerking the bar off the floor — you lose core tension and your starting position.',
        'Hips shooting up before your shoulders — turns the lift into a stiff-legged deadlift that overloads your back.',
      ],
      tips: [
        'Before you lift, “take the slack out”: pull the bar up slightly until you hear the plates make contact with the bar.',
        'Match your stance width to your hip mobility — too wide makes it hard to keep your back straight.',
      ],
    },
  },
  'cable-kickback': {
    name: 'Cable Glute Kickback',
    content: {
      steps: [
        'Strap the cuff around your ankle and set the cable pulley to the lowest position.',
        'Stand facing the machine, hold on to the frame, lean your torso slightly forward and bend your standing leg a little.',
        'Brace your abs and set your pelvis in neutral, without arching your lower back.',
        'As you exhale, drive your leg back and slightly up, leading with your heel and squeezing your glute.',
        'Hold the end position for a second, then inhale and slowly return to the start.',
      ],
      mistakes: [
        'Arching your lower back as you kick — shifts the work from the glute to the lower back.',
        'Swinging your whole body — the movement comes from momentum instead of the glute.',
        'Too much weight — shortens the range of motion and makes it impossible to control the return.',
      ],
      tips: [
        'Think of pushing a wall behind you with your heel, not of swinging your leg as high as possible.',
        'Choose a weight that lets you hold the pause at peak contraction for the whole set.',
      ],
    },
  },
  'hip-abduction': {
    name: 'Hip Abduction (Machine)',
    content: {
      steps: [
        'Sit on the machine, rest your back against the pad and position the pads on the outside of your knees.',
        'Grab the handles, brace your abs and place your feet on the footrests.',
        'As you exhale, push your legs apart through a full, controlled range of motion.',
        'Pause briefly at the end position and feel the tension on the sides of your glutes.',
        'As you inhale, slowly return without letting the weights slam into the stack.',
      ],
      mistakes: [
        'Bouncing quickly off the stack — you lose tension during the return phase.',
        'Lifting your back off the pad and rocking your torso — the movement no longer isolates the glutes.',
        'A short range of motion with too much weight — the muscles work through only part of the movement.',
      ],
      tips: [
        'Leaning your torso slightly forward hits the gluteus maximus harder; sitting upright targets the gluteus medius.',
        'Use a slow return, e.g. 2–3 seconds, to feel the muscles working better.',
      ],
    },
  },
  'hip-adduction': {
    name: 'Hip Adduction (Machine)',
    content: {
      steps: [
        'Sit on the machine, rest your back against the pad and position the pads on the inside of your knees.',
        'Set the starting range so you feel a stretch in your adductors without pain in the groin.',
        'Brace your abs and grab the handles, keeping your pelvis against the backrest.',
        'As you exhale, squeeze your legs together until the pads almost touch.',
        'As you inhale, slowly open your legs back to the starting position, controlling the weight.',
      ],
      mistakes: [
        'Too wide a starting range — risks straining the groin muscles.',
        'Slamming your legs together — the movement comes from momentum instead of muscle work.',
        'Lifting your pelvis off the seat — shifts the work to other muscles.',
      ],
      tips: [
        'Increase the range gradually week by week, starting with a moderate width.',
        'Do your first set with a light weight as an adductor warm-up.',
      ],
    },
  },
  'standing-calf-raise': {
    name: 'Standing Calf Raise',
    content: {
      steps: [
        'Step under the machine pads and place the balls of your feet on the edge of the platform.',
        'Straighten your legs with your knees slightly unlocked, brace your abs and keep your torso upright.',
        'Lower your heels as far as possible until you feel a stretch in your calves.',
        'As you exhale, rise as high as you can onto your toes, shifting the weight toward your big toe.',
        'Hold for a second at the top, then inhale and slowly lower your heels.',
      ],
      mistakes: [
        'Bouncing at the bottom — the Achilles tendon does the work instead of the muscles.',
        'Bending your knees during the movement — you help yourself with your thighs instead of your calves.',
        'Partial range of motion — cuts the muscle work down to a few centimetres of movement.',
      ],
      tips: [
        'Pause for 1–2 seconds in the stretch at the bottom to eliminate the bounce.',
        'Calves respond well to higher rep ranges, e.g. 10–20.',
      ],
    },
  },
  'seated-calf-raise': {
    name: 'Seated Calf Raise',
    content: {
      steps: [
        'Sit on the machine, place the balls of your feet on the platform and the pad on your thighs just above your knees.',
        'Release the safety lock by raising your heels slightly, and keep your torso upright.',
        'Lower your heels as far as possible until you feel a stretch in your calves.',
        'As you exhale, raise your heels as high as you can, rising onto your toes.',
        'Hold the peak contraction for a second, then inhale and slowly lower your heels.',
      ],
      mistakes: [
        'Bouncing the weight at the bottom — overloads the Achilles tendon and reduces the muscle’s work.',
        'Helping with your hands or torso — takes the load off your calves.',
        'Too short a range of motion — the soleus works only partially.',
      ],
      tips: [
        'The seated version targets the soleus more, so combine it with the standing version.',
        'Work slowly, e.g. 2 seconds up and 2 seconds down.',
      ],
    },
  },
  'crunch': {
    name: 'Crunch',
    content: {
      steps: [
        'Lie on your back, bend your knees and place your feet flat on the floor.',
        'Rest your hands lightly behind your ears or cross them over your chest.',
        'Brace your abs and press your lower back into the floor.',
        'As you exhale, curl your torso up, lifting your shoulder blades off the floor and bringing your ribs toward your pelvis.',
        'Pause briefly at the top, then inhale and slowly return to lying down.',
      ],
      mistakes: [
        'Pulling your head with your hands — overloads the neck.',
        'Coming all the way up into a sit-up — in the top phase mainly the hip flexors work.',
        'Bouncing quickly off the floor — the movement comes from momentum instead of your abs.',
      ],
      tips: [
        'Keep a fist-sized gap between your chin and your chest.',
        'Think of curling your torso vertebra by vertebra, not of lifting it up.',
      ],
    },
  },
  'cable-crunch': {
    name: 'Cable Crunch',
    content: {
      steps: [
        'Attach a rope to the high pulley and kneel facing it about half a metre away.',
        'Grab the rope and hold your hands at the sides of your head or by your forehead.',
        'Keep your hips high above your knees and lean your torso slightly forward.',
        'As you exhale, curl your torso down, bringing your elbows toward your thighs and rounding your back.',
        'As you inhale, slowly come back up, controlling the weight, without leaning all the way back.',
      ],
      mistakes: [
        'Moving from the hips instead of curling the torso — the hip flexors and arms work, not the abs.',
        'Pulling the rope with your arms — takes the load off your abs.',
        'Too much weight — shortens the range of motion and forces you to sit back on your heels.',
      ],
      tips: [
        'Keep your hips in place for the whole set; only your torso moves.',
        'Pause briefly at the bottom with your abs fully contracted.',
      ],
    },
  },
  'hanging-leg-raise': {
    name: 'Hanging Leg Raise',
    content: {
      steps: [
        'Hang from the bar with an overhand grip at shoulder width, arms straight.',
        'Brace your abs and pull your shoulder blades down slightly to stabilise your body and avoid swinging.',
        'As you exhale, raise your legs in front of you to at least hip height, then tuck your pelvis toward your ribs at the end.',
        'Pause briefly in the top position.',
        'As you inhale, slowly lower your legs, staying in control without setting your body swinging.',
      ],
      mistakes: [
        'Swinging and kicking your legs up — the movement comes from momentum instead of your abs.',
        'Not tucking your pelvis — mainly the hip flexors work.',
        'Dropping your legs quickly — sets your body swinging and you lose control.',
      ],
      tips: [
        'Easier version: raise your bent knees to your chest.',
        'Harder version: raise your straight legs all the way to the bar.',
      ],
    },
  },
  'plank': {
    name: 'Plank',
    content: {
      steps: [
        'Rest your forearms on the floor with your elbows directly under your shoulders.',
        'Extend your legs back and rest on your toes.',
        'Form a straight line from head to heels, with your eyes on the floor.',
        'Brace your abs, glutes and thighs, tucking your pelvis slightly.',
        'Breathe calmly and evenly, holding the tension until the time is up.',
      ],
      mistakes: [
        'Sagging hips — overloads the lower back.',
        'Hips too high — your abs stop working.',
        'Holding your breath — you tire faster and your blood pressure rises.',
      ],
      tips: [
        'A shorter plank in perfect position beats a long one with sagging hips.',
        'You will engage your abs harder if you “pull” your elbows toward your feet.',
        'Easier version: rest on your knees instead of your feet.',
      ],
    },
  },
  'russian-twist': {
    name: 'Russian Twist',
    content: {
      steps: [
        'Sit on the floor, bend your knees and rest your heels on the ground.',
        'Lean your torso back about 45°, keeping your back straight.',
        'Clasp your hands in front of your chest and brace your abs.',
        'As you exhale, rotate your torso to one side, bringing your hands next to your hip.',
        'Return to the centre and rotate to the other side, keeping the same lean throughout.',
      ],
      mistakes: [
        'Swinging only your arms — your torso does not rotate and the obliques do not work.',
        'Rounded back — overloads the spine.',
        'Going too fast — the movement loses control and range.',
      ],
      tips: [
        'Harder version: lift your feet off the floor or hold a weight.',
        'Count a twist to both sides as one rep, unless agreed otherwise.',
      ],
    },
  },
  'ab-wheel': {
    name: 'Ab Wheel Rollout',
    content: {
      steps: [
        'Kneel on a mat and grip the wheel with both hands under your shoulders.',
        'Brace your abs and glutes, tucking your pelvis slightly.',
        'As you inhale, slowly roll the wheel forward, extending your body.',
        'Stop at the point where you can still keep your lower back straight.',
        'As you exhale, pull the wheel back, contracting your abs.',
      ],
      mistakes: [
        'Sagging in the lower back — puts heavy strain on the spine.',
        'Rolling out too far at first — loss of control and a possible fall.',
        'Returning with your hips instead of your abs — a different muscle group does the work.',
      ],
      tips: [
        'Increase the range gradually; you can roll the wheel toward a wall to set your limit.',
        'Harder version: do the movement from your feet instead of your knees.',
      ],
    },
  },
  'kettlebell-swing': {
    name: 'Kettlebell Swing',
    content: {
      steps: [
        'Stand with your feet shoulder-width apart or slightly wider and place the kettlebell on the floor about 30 cm in front of you.',
        'Push your hips back, grab the kettlebell with both hands, straighten your back and brace your core.',
        'Hike the kettlebell back between your legs, like snapping a football.',
        'Drive your hips forward explosively as you exhale, squeezing your glutes so the kettlebell floats up to chest height.',
        'Let the kettlebell drop and, as you inhale, push your hips back, flowing smoothly into the next rep.',
      ],
      mistakes: [
        'Lifting the kettlebell with your arms — overloads the shoulders, while the movement should come from the hips.',
        'Squatting instead of hinging at the hips — mainly the thighs work.',
        'Rounding your back at the bottom — increases the load on the lower back.',
        'Leaning back at the top — overloads the spine.',
      ],
      tips: [
        'Treat your arms like ropes — they transfer force but do not lift the kettlebell.',
        'At the top, hold a standing plank position: glutes, abs and thighs braced.',
      ],
    },
  },
  'clean-and-press': {
    name: 'Clean and Press',
    content: {
      steps: [
        'Stand with your feet hip-width apart, the bar over your midfoot, and grip it overhand slightly wider than your shoulders.',
        'Set your back straight, take a breath, brace your core and lift the bar to knee height.',
        'Explosively extend your hips and knees, pull the bar up along your body and quickly whip your elbows under the bar.',
        'Catch the bar on the front of your shoulders with your knees slightly bent and stand up steadily.',
        'With your abs braced, press the bar overhead, moving your head slightly back and then back under the bar.',
        'Lower the bar under control to your shoulders, then to your hips and down to the floor.',
      ],
      mistakes: [
        'Pulling the bar with your arms — the movement should come from an explosive hip extension.',
        'Bar drifting away from your body — lengthens the lever and loads your back.',
        'Overarching your lower back during the press — overloads the lower spine.',
        'Turning your elbows over slowly on the catch — the bar hits your shoulders or drifts forward.',
      ],
      tips: [
        'Learn the technique with an empty bar and only then add weight.',
        'Start each rep fresh, from a solid setup position.',
      ],
    },
  },
  'burpee': {
    name: 'Burpee',
    content: {
      steps: [
        'Stand tall with your feet hip-width apart.',
        'Squat down and place your hands on the floor in front of your feet.',
        'Kick your legs back into a high plank position with your abs braced.',
        'Do a push-up, keeping your body in a straight line.',
        'Jump your feet back to your hands and jump up, reaching your arms overhead.',
        'Land softly on slightly bent legs and flow smoothly into the next rep.',
      ],
      mistakes: [
        'Sagging hips in the plank — overloads the lower back.',
        'Landing hard on straight legs — stresses the knee joints.',
        'Losing technique as you tire — better to slow down than to do sloppy reps.',
      ],
      tips: [
        'Easier version: step back into the plank and skip the push-up and the jump.',
        'Breathe rhythmically — exhale on the push-up and the jump.',
      ],
    },
  },
  'bodyweight-squat': {
    name: 'Bodyweight Squat',
    content: {
      steps: [
        'Stand with your feet shoulder-width apart, toes turned slightly out.',
        'Extend your arms in front of you or clasp your hands in front of your chest.',
        'As you inhale, push your hips back and bend your knees, going as low as you can with a straight back.',
        'Keep your knees in line with your toes and your weight spread over your whole foot.',
        'As you exhale, stand up, pushing the floor away with your feet and squeezing your glutes at the top.',
      ],
      mistakes: [
        'Knees caving in — overloads the knee joints.',
        'Lifting your heels off the floor — shifts the weight onto your toes and knees.',
        'Rounding your back at the bottom — reduces spinal stability.',
      ],
      tips: [
        'Match the depth to your mobility — go as low as you can while keeping your back straight.',
        'Harder version: add a 3-second descent or a pause at the bottom.',
      ],
    },
  },
  'reverse-lunge-bodyweight': {
    name: 'Reverse Lunge (Bodyweight)',
    content: {
      steps: [
        'Stand tall with your feet hip-width apart and your hands on your hips.',
        'As you inhale, take a big step back with one leg, landing on the ball of your foot.',
        'Lower yourself until both knees are bent to about 90° and your back knee almost touches the floor.',
        'Keep your torso upright and your front knee over your foot.',
        'As you exhale, push off with your front leg and return to the starting position.',
      ],
      mistakes: [
        'Too short a step — your front knee travels far past your toes and loads the joint more.',
        'Banging your back knee on the floor — risks knee pain.',
        'Front knee caving in — overloads the knee joint.',
      ],
      tips: [
        'Reverse lunges are easier on the knees than forward lunges, so they are a good place to start.',
        'Harder version: hold dumbbells.',
      ],
    },
  },
  'step-up-dumbbell': {
    name: 'Dumbbell Step-Up',
    content: {
      steps: [
        'Hold dumbbells and stand facing a stable box or bench at knee height.',
        'Place the whole foot of one leg on the box.',
        'Lean your torso slightly forward and, as you exhale, step up, driving through the leg on the box.',
        'Stand tall at the top, bringing your other foot up or keeping it in the air.',
        'As you inhale, slowly step down with the leg that came up last, controlling the movement with your working leg.',
      ],
      mistakes: [
        'Pushing off with the bottom leg — the work shifts away from the leg on the box.',
        'Knee caving in — overloads the knee joint.',
        'Too high a box — forces you to round your back and lose control.',
      ],
      tips: [
        'Do all the reps on one leg, then switch sides.',
        'A slow descent works your thigh and glute muscles harder.',
      ],
    },
  },
  'single-leg-glute-bridge': {
    name: 'Single-Leg Glute Bridge',
    content: {
      steps: [
        'Lie on your back, bend one leg and place your foot flat on the floor close to your glutes.',
        'Straighten your other leg so both thighs are parallel (easier: bend that knee to 90°) and hold it there for the whole movement.',
        'Brace your abs and press the heel of your standing leg into the floor.',
        'As you exhale, lift your hips until your body forms a line from your shoulders to your knee.',
        'Hold for a second at the top, then inhale and slowly lower your hips.',
      ],
      mistakes: [
        'Pelvis dropping toward the raised leg — no stability and uneven work.',
        'Overarching your lower back at the top — shifts the work from the glute to your back.',
        'Pushing through your toes — the quads work harder instead of the glute.',
      ],
      tips: [
        'Easier version: a glute bridge on both legs.',
        'Harder version: rest your shoulders on a bench or your foot on a raised surface.',
      ],
    },
  },
  'superman': {
    name: 'Superman',
    content: {
      steps: [
        'Lie on your stomach, stretch your arms out in front of you and your legs straight back.',
        'Keep your head neutral, with your eyes on the floor.',
        'Squeeze your glutes and, as you exhale, lift your arms, chest and legs about 15 cm (6 in) off the floor at the same time.',
        'Hold the top position for 2–3 seconds.',
        'As you inhale, slowly lower your arms and legs to the floor.',
      ],
      mistakes: [
        'Throwing your head back — overloads the neck.',
        'Jerking your limbs up — the movement comes from momentum instead of controlled work.',
        'Arching your back excessively — puts too much load on the lower back.',
      ],
      tips: [
        'Think of lengthening your body in both directions, not of lifting as high as possible.',
        'Easier version: alternately lift your right arm and left leg.',
      ],
    },
  },
  'pike-push-up': {
    name: 'Pike Push-Up',
    content: {
      steps: [
        'Get into a high plank position, then lift your hips high to form an inverted “V”.',
        'Place your hands slightly wider than your shoulders, with your head between your arms.',
        'As you inhale, bend your elbows and lower your head toward the floor in front of your hands.',
        'Keep your elbows angled slightly back, without flaring them wide to the sides.',
        'As you exhale, push yourself back up, straightening your arms.',
      ],
      mistakes: [
        'Hips dropping during the movement — it turns into a regular push-up and your shoulders work less.',
        'Elbows flared wide — overloads the shoulder joints.',
        'Dropping your head without control — you risk hitting the floor.',
      ],
      tips: [
        'Harder version: rest your feet on a bench or box.',
        'The closer you put your feet to your hands, the more vertical the press becomes.',
      ],
    },
  },
  'diamond-push-up': {
    name: 'Diamond Push-Up',
    content: {
      steps: [
        'Get into a high plank and place your hands under your chest so your thumbs and index fingers form a diamond.',
        'Keep your body in a straight line and brace your abs and glutes.',
        'As you inhale, lower yourself with your elbows close to your torso until your chest nears your hands.',
        'As you exhale, push yourself back up, straightening your arms and feeling your triceps work.',
      ],
      mistakes: [
        'Sagging hips — overloads the lower back.',
        'Elbows flaring out — your triceps work less and your shoulders are overloaded.',
        'Shortened range of motion — the muscles work only partially.',
      ],
      tips: [
        'Easier version: do the exercise from your knees.',
        'If your wrists feel uncomfortable, move your hands slightly apart.',
      ],
    },
  },
  'inverted-row': {
    name: 'Inverted Row',
    content: {
      steps: [
        'Set a bar in a Smith machine or rack at waist height and lie down underneath it.',
        'Grip the bar overhand slightly wider than your shoulders, straighten your body and rest your heels on the floor.',
        'Brace your abs and glutes, keeping your body in a straight line.',
        'As you exhale, pull your chest to the bar, squeezing your shoulder blades together.',
        'As you inhale, slowly lower your body until your arms are fully straight.',
      ],
      mistakes: [
        'Sagging hips — you lose core tension and shorten the range of motion.',
        'Pulling with your arms alone without retracting your shoulder blades — your back works less.',
        'Reaching your chin toward the bar — shortens the movement and strains your neck.',
      ],
      tips: [
        'Easier version: bend your knees or set the bar higher.',
        'Harder version: rest your feet on a bench.',
      ],
    },
  },
  'side-plank': {
    name: 'Side Plank',
    content: {
      steps: [
        'Lie on your side and rest your forearm on the floor, elbow under your shoulder.',
        'Stack your legs on top of each other or place your top foot in front of the bottom one.',
        'Lift your hips, forming a straight line from head to feet.',
        'Brace your abs and glutes; rest your free hand on your hip or reach it up.',
        'Breathe calmly, holding the position for the set time, then switch sides.',
      ],
      mistakes: [
        'Sagging hips — the obliques stop working.',
        'Pushing your hips back — your body loses its line and stability.',
        'Sinking into your shoulder — overloads the shoulder joint.',
      ],
      tips: [
        'Easier version: rest on your bottom knee.',
        'Harder version: lift your top leg or support yourself on your hand instead of your forearm.',
      ],
    },
  },
  'mountain-climber': {
    name: 'Mountain Climber',
    content: {
      steps: [
        'Get into a high plank position, hands under your shoulders, body in a straight line.',
        'Brace your abs and keep your hips in line between your shoulders and heels, no higher than your shoulders.',
        'Drive one knee explosively toward your chest.',
        'Quickly switch legs, extending one back while pulling the other in.',
        'Keep your breathing rhythmic and your pace steady for the whole set.',
      ],
      mistakes: [
        'Hips high in the air — your abs work less.',
        'Shoulders drifting behind your hands — overloads your wrists and shoulders.',
        'Short, sloppy leg movements — the exercise loses its effectiveness.',
      ],
      tips: [
        'Easier version: move slowly, placing each foot back on the floor.',
        'Count pulling in both legs as one rep, unless agreed otherwise.',
      ],
    },
  },
  'calf-raise-bodyweight': {
    name: 'Bodyweight Calf Raise',
    content: {
      steps: [
        'Stand with the balls of your feet on the edge of a step and hold on to a railing or wall.',
        'Lower your heels below the edge until you feel a stretch in your calves.',
        'As you exhale, rise as high as you can onto your toes.',
        'Hold the top position for a second.',
        'As you inhale, slowly lower your heels into a full stretch.',
      ],
      mistakes: [
        'Bouncing and a fast pace — the calves work less and the tendon more.',
        'Partial range of motion — limits the muscle work.',
        'Bending your knees — you help yourself with your thighs.',
      ],
      tips: [
        'Harder version: do the exercise on one leg.',
        'You can also train without a step, but the range of motion will be smaller.',
      ],
    },
  },
  'floor-press-dumbbell': {
    name: 'Dumbbell Floor Press',
    content: {
      steps: [
        'Sit on the floor with the dumbbells on your thighs, then lie back with your knees bent.',
        'Raise the dumbbells over your chest, retract your shoulder blades and press them into the floor.',
        'As you inhale, lower the dumbbells until the backs of your upper arms lightly touch the floor.',
        'Keep your elbows at about 45° to your torso.',
        'As you exhale, press the dumbbells up, straightening your arms over your chest.',
      ],
      mistakes: [
        'Banging your elbows on the floor — risks elbow joint pain.',
        'Elbows flared wide — overloads the shoulder joints.',
        'Bouncing your arms off the floor — the movement loses control and tension.',
      ],
      tips: [
        'Pause briefly with your arms on the floor to eliminate the bounce.',
        'The limited range of motion makes it a good option for sensitive shoulders.',
      ],
    },
  },
  'running': {
    name: 'Running',
    content: {
      steps: [
        'Start with 5–10 minutes of walking or jogging to warm up your muscles and joints.',
        'Run with an upright torso, leaning slightly forward from the ankles.',
        'Land with your foot close to under your centre of mass, not far out in front of you.',
        'Keep your arms relaxed, elbows bent about 90°, hands moving forward and back.',
        'Hold a conversational pace at which you can comfortably speak in full sentences.',
        'Finish by slowing to a jog or walk for a few minutes.',
      ],
      mistakes: [
        'Starting too fast — you tire quickly and struggle to hold your pace.',
        'Reaching your foot far out in front — increases the load on your knees.',
        'Increasing distance too much week to week — raises the risk of overuse injuries.',
        'Tense shoulders and clenched fists — you waste energy.',
      ],
      tips: [
        'Do most of your runs at an easy pace and treat fast sections as an extra.',
        'Increase your weekly distance gradually, e.g. by about 10%.',
        'A quicker cadence with shorter strides usually reduces the load on your joints.',
      ],
    },
  },
  'treadmill': {
    name: 'Treadmill',
    content: {
      steps: [
        'Stand on the side rails of the treadmill, start it at a low speed and step onto the belt.',
        'Start with a few minutes of walking, then gradually increase the speed.',
        'Set the incline to about 1% so the run feels more like running outdoors.',
        'Run in the middle of the belt, with an upright posture and your eyes straight ahead.',
        'Keep your arms loose, without leaning on the handrails.',
        'Finish by slowing to a walk for a few minutes before you stop the treadmill.',
      ],
      mistakes: [
        'Holding the handrails — disrupts your technique and reduces the effort.',
        'Running too close to the front of the belt — shortens your stride and risks tripping.',
        'Increasing the speed too quickly — you lose control of your stride.',
      ],
      tips: [
        'Walking on a steep incline is a demanding form of cardio with less stress on your joints.',
        'Clip on the safety key, which stops the treadmill if you move too far away.',
      ],
    },
  },
  'cycling': {
    name: 'Stationary Bike',
    content: {
      steps: [
        'Set the saddle so your leg is almost straight when the pedal is at its lowest point.',
        'Adjust the handlebars so your back is straight and your shoulders relaxed.',
        'Start with 5 minutes of easy pedalling at low resistance.',
        'Keep a cadence of about 80–100 revolutions per minute, with the ball of your foot over the pedal axle and smooth, even pressure.',
        'Increase the resistance to a level at which you can talk, but with effort, or do intervals.',
        'Finish by lowering the resistance and pedalling easily for a few minutes.',
      ],
      mistakes: [
        'Saddle set too low — overloads the knee joints.',
        'Hips rocking on the saddle — the saddle is too high.',
        'Too much resistance at a low cadence — loads your knees instead of building endurance.',
      ],
      tips: [
        'Mix easy rides in the conversational zone with short, intense efforts.',
        'If the bike measures power or heart rate, use it to control the intensity.',
      ],
    },
  },
  'rowing-machine': {
    name: 'Rowing Machine',
    content: {
      steps: [
        'Strap your feet in so the strap crosses the widest part of your foot, and set the damper to 3–5.',
        'Get into the starting position: knees bent, arms straight, torso leaning slightly forward.',
        'Start the stroke by driving with your legs, keeping your arms straight.',
        'When your legs are almost straight, lean your torso back slightly and pull the handle to your lower ribs.',
        'Return in reverse order: arms, torso, and finally bend your knees.',
        'Keep a steady rhythm in which the recovery takes about twice as long as the drive.',
      ],
      mistakes: [
        'Pulling with your arms instead of your legs — tires your arms quickly and lowers your power.',
        'Rounding your back — overloads the lower back.',
        'Too high a damper setting — does not make you more efficient but strains your back.',
        'Bending your knees before your arms are extended on the recovery — the handle catches on your knees.',
      ],
      tips: [
        'Remember the order: legs, torso, arms — and the reverse on the recovery.',
        'Track your pace on the monitor (time per 500 m) and your strokes per minute.',
      ],
    },
  },
  'stair-climber': {
    name: 'Stair Climber',
    content: {
      steps: [
        'Step onto the machine and start it at a low speed.',
        'Place your whole foot on each step and keep an upright posture.',
        'Lean your torso slightly forward from the hips, without hunching.',
        'Hold the handrails only lightly, for balance.',
        'Set a pace at which you can talk with effort, or vary the speed in intervals.',
      ],
      mistakes: [
        'Leaning heavily on the handrails — reduces the work for your legs and strains your wrists.',
        'Stepping only on your toes — overloads your calves and Achilles tendons.',
        'Hunching over — reduces glute engagement and strains your back.',
      ],
      tips: [
        'Squeeze your glutes with every step to engage them better.',
        'Start with short sessions, e.g. 10 minutes, and lengthen them gradually.',
      ],
    },
  },
  'jump-rope': {
    name: 'Jump Rope',
    content: {
      steps: [
        'Adjust the rope length: standing on the middle of the rope, the handles should reach your armpits.',
        'Keep your elbows close to your torso and turn the rope with your wrists.',
        'Jump low, on the balls of your feet, with your knees slightly bent.',
        'Keep an upright posture and your eyes straight ahead.',
        'Breathe evenly and keep a steady rhythm for the set time.',
      ],
      mistakes: [
        'Jumping high — you tire faster and put more stress on your joints.',
        'Landing on your heels — sends the impact into your knees.',
        'Turning the rope with your whole arms — tires your shoulders quickly.',
      ],
      tips: [
        'Start with intervals, e.g. 30 seconds of jumping and 30 seconds of rest.',
        'Jump on a soft, even surface, e.g. a mat or a wooden floor.',
      ],
    },
  },
  'incline-chest-press-machine': {
    name: 'Incline Chest Press (Machine)',
    content: {
      steps: [
        'Set the seat so the handles are level with your upper chest, just below the collarbones.',
        'Sit with your back and head against the pad, retract your shoulder blades and plant your feet firmly.',
        'Grip the handles overhand, keeping your elbows slightly below shoulder level.',
        'Breathing out, press the handles away from your chest, up at an angle, until your arms are almost straight.',
        'Breathing in, slowly return until you feel a stretch across your chest.',
      ],
      mistakes: [
        'Seat set too low — the work shifts to your shoulders instead of your upper chest.',
        'Shoulder blades coming off the pad — your shoulders roll forward and lose stability.',
        'Cutting the bottom of the movement short — your chest never works through a full stretch.',
      ],
      tips: [
        'Don’t lock your elbows at the top — keep tension in the muscles for the whole set.',
        'Lower the handles more slowly than you press them (about 2–3 s).',
        'If the machine has independent arms, you can work one arm at a time to even out side-to-side differences.',
      ],
    },
  },
  'preacher-curl-dumbbell': {
    name: 'Preacher Curl (Dumbbell)',
    content: {
      steps: [
        'Set the preacher bench seat so your armpit rests against the top edge of the pad.',
        'Hold a dumbbell with an underhand grip, lay the back of your upper arm flat on the pad and steady yourself with the other hand.',
        'Breathing out, curl the dumbbell up toward your shoulder.',
        'Stop just before your forearm is vertical so the tension stays on.',
        'Breathing in, slowly lower the dumbbell until your arm is almost straight, then repeat on the other side.',
      ],
      mistakes: [
        'Dropping fast into full extension — puts heavy stress on the biceps tendon and the elbow.',
        'Lifting your arm off the pad — lets your shoulder cheat the movement.',
        'Twisting the wrist — the forearm takes over part of the work.',
      ],
      tips: [
        'Control the lowering phase — that is where the biceps is most stretched.',
        'Start with your weaker arm and match the reps with the other one.',
        'In a superset with triceps extensions, rest only after both exercises.',
      ],
    },
  },
  'v-up': {
    name: 'V-Up',
    content: {
      steps: [
        'Lie on your back on a mat with your legs straight and your arms extended overhead.',
        'Brace your abs and press your lower back into the floor.',
        'Breathing out, lift your straight legs and torso at the same time, reaching your hands toward your feet.',
        'At the top, balance briefly on your glutes so your body forms a V.',
        'Breathing in, slowly lower your legs and torso, stopping just short of the floor before the next rep.',
      ],
      mistakes: [
        'Jerking your body up — momentum does the work instead of your abs.',
        'Dropping limply onto the mat — you lose tension and load your lower back.',
        'Heavily bent knees and a rounded back — they shorten the lever and the range of motion.',
      ],
      tips: [
        'If the full version is too hard, start with bent knees (tuck-ups).',
        'Look toward your feet, not the ceiling — it is easier to keep your torso curled at the top.',
        'Quality over quantity — stop the set once you start jerking.',
      ],
    },
  },
  'standing-underhand-fly-dumbbell': {
    name: 'Standing Underhand Dumbbell Chest Fly',
    content: {
      steps: [
        'Stand tall, feet hip-width apart, holding one dumbbell with an underhand grip (palm facing forward).',
        'Let the arm hang by your side with a slight bend in the elbow, and keep that bend for the whole set.',
        'Breathing out, sweep the arm forward, up and in until your hand is in front of the middle of your upper chest at shoulder height.',
        'Squeeze your upper chest hard for a moment at the top.',
        'Breathing in, lower the dumbbell slowly along the same path; switch arms after the set.',
      ],
      mistakes: [
        'Too much weight — the front delt takes over instead of the chest.',
        'Leaning back — momentum instead of muscle.',
        'Raising the arm straight forward — without moving toward the midline the chest barely works.',
      ],
      tips: [
        'This is an upper-chest exercise, not a shoulder one: light weight, full control.',
        'Think of pulling your arm toward the opposite shoulder.',
        'Count reps per side.',
      ],
    },
  },
  'low-cable-fly': {
    name: 'Low Cable Fly Crossover',
    content: {
      steps: [
        'Set both pulleys to the lowest position, grab the handles and stand in the middle with one foot slightly forward.',
        'Arms low by your sides, elbows slightly bent, chest up, shoulder blades pulled back.',
        'Breathing out, sweep the handles up and together until they meet in front of your upper chest.',
        'Squeeze your chest for a moment at the top.',
        'Breathing in, slowly return to the stretch without letting the weight yank your arms.',
      ],
      mistakes: [
        'Bending and straightening the elbows — the fly turns into a press.',
        'Shrugging the shoulders — the traps take over from the chest.',
        'Returning too fast — you lose the most useful, stretched part of the rep.',
      ],
      tips: [
        'Set the elbow angle at the start of the set and keep it.',
        'Lean your torso slightly forward so the cables follow the upper-chest fibres.',
        'Go for a moderate weight and full range rather than maximum load.',
      ],
    },
  },
  'lat-pulldown-single-arm': {
    name: 'Single Arm Lat Pulldown',
    content: {
      steps: [
        'Attach a single handle to a high pulley and kneel facing it with your shoulder under the cable.',
        'Grab the handle with one hand, reach up and feel the stretch in your lat.',
        'Breathing out, drive the elbow down toward your hip, bringing the handle to the side of your chest.',
        'Pause briefly at the bottom and squeeze your lat.',
        'Breathing in, slowly return to a full stretch; switch sides after the set.',
      ],
      mistakes: [
        'Pulling with the biceps — the elbow stays in front instead of travelling to the hip.',
        'Twisting and leaning back — momentum instead of back work.',
        'Not straightening the arm at the top — the lat never works in a stretch.',
      ],
      tips: [
        'Think of your hand as a hook and lead the movement with your elbow.',
        'Kneeling locks your pelvis and helps you focus on one side.',
        'Count reps per side.',
      ],
    },
  },
  'cable-row-single-arm': {
    name: 'Single Arm Cable Row',
    content: {
      steps: [
        'Set the pulley at chest height, attach a single handle and half-kneel on one knee facing the machine.',
        'Hold the handle in the hand on the side of the down knee, arm straight, letting the shoulder reach forward slightly.',
        'Breathing out, row the handle to the side of your torso, elbow travelling back close to the body.',
        'At the end of the rep, pull your shoulder blade toward your spine.',
        'Breathing in, slowly straighten the arm; switch sides and knees after the set.',
      ],
      mistakes: [
        'Rotating the whole torso — the hips do the work instead of the back.',
        'Elbow flaring far from the body — the work shifts to the rear delt.',
        'Rushing the return — no stretch for the back muscles.',
      ],
      tips: [
        'The half-kneeling stance locks the pelvis and keeps the torso stable.',
        'Pull toward your hip, not your shoulder, to work the lat harder.',
        'Count reps per side.',
      ],
    },
  },
  'lu-raise-dumbbell': {
    name: 'Lu Raise',
    content: {
      steps: [
        'Stand tall with light dumbbells, arms by your sides, thumbs pointing forward.',
        'Brace your abs and glutes so you don’t lean back.',
        'Breathing out, raise your straight arms out to the sides to shoulder height.',
        'Keep going up until the dumbbells are overhead, palms facing forward.',
        'Breathing in, lower the dumbbells slowly along the same path.',
      ],
      mistakes: [
        'Too much weight — without control at the top you load the shoulder joint.',
        'Arching your back at the top — compensating for missing mobility.',
        'Bending the elbows — the raise turns into a press.',
      ],
      tips: [
        'Use much lighter dumbbells than for regular lateral raises.',
        'It strengthens the whole shoulder and upper traps through a full range.',
        'If overhead hurts, stop at shoulder height.',
      ],
    },
  },
  'reverse-fly-cable': {
    name: 'Single Arm Reverse Fly (Cable)',
    content: {
      steps: [
        'Set a pulley at shoulder height, stand side-on and grab the handle with your far hand.',
        'Reach the arm across your chest toward the pulley at shoulder height, elbow slightly bent.',
        'Breathing out, sweep the arm out to the side, keeping the same bend in the elbow, until it lines up with your shoulders.',
        'At the end, squeeze your rear delt and pull your shoulder blade back.',
        'Breathing in, slowly return to the start; switch sides after the set.',
      ],
      mistakes: [
        'Pulling with the elbow like a row — the back takes over.',
        'Twisting the torso with the arm — momentum instead of rear-delt work.',
        'Shrugging the shoulder — the traps take over.',
      ],
      tips: [
        'Light weight and full control work best here.',
        'Think about pushing your hand as far away from you as possible.',
        'Count reps per side.',
      ],
    },
  },
  'behind-back-curl-cable': {
    name: 'Behind the Back Cable Curl',
    content: {
      steps: [
        'Attach a single handle to a low pulley, stand facing away from it and hold the handle with an underhand grip.',
        'Step forward so your arm sits slightly behind your torso and the biceps is stretched.',
        'Breathing out, curl the handle forward and up toward your shoulder.',
        'Squeeze the biceps hard at the top for a moment.',
        'Breathing in, lower slowly to a full stretch behind your body; switch arms after the set.',
      ],
      mistakes: [
        'Swinging the elbow forward — the front delt takes over.',
        'Leaning forward on every rep — you lose the stretch.',
        'Too much weight — it cuts the bottom, most valuable part of the range.',
      ],
      tips: [
        'The point of this curl is the stretch behind your back — don’t shorten it.',
        'Keep the elbow still, just behind the line of your torso.',
        'Count reps per side.',
      ],
    },
  },
  'hip-thrust-machine': {
    name: 'Hip Thrust (Machine)',
    content: {
      steps: [
        'Sit in the machine with your upper back on the pad and the padded lever across your hips.',
        'Put your feet on the platform hip-width apart so your shins are vertical at the top.',
        'Breathing out, drive your hips up until your torso and thighs form a straight line.',
        'Squeeze your glutes hard at the top, chin slightly tucked.',
        'Breathing in, lower your hips slowly without fully resting the weight between reps.',
      ],
      mistakes: [
        'Overarching the lower back at the top — the work moves from the glutes to the back.',
        'Feet too close to your glutes — the quads take over.',
        'Bouncing the weight at the bottom — no control and no tension.',
      ],
      tips: [
        'Look ahead, not at the ceiling — it keeps your spine neutral.',
        'Pause for 1 s at the top of every rep.',
        'Push through your heels.',
      ],
    },
  },
  'knee-raise-parallel-bars': {
    name: 'Knee Raise (Parallel Bars)',
    content: {
      steps: [
        'Get up on a captain’s chair, back against the pad and forearms on the arm pads; on plain parallel bars, support yourself on straight arms.',
        'Pull your shoulders down, legs hanging freely.',
        'Breathing out, raise your bent knees toward your chest, curling your pelvis up slightly.',
        'Squeeze your abs for a moment at the top.',
        'Breathing in, lower your legs slowly without swinging.',
      ],
      mistakes: [
        'Swinging the legs — momentum instead of abs.',
        'Sinking into the shoulders — overloads the shoulder joints.',
        'Raising the knees only to hip height without curling the pelvis — mostly hip flexors work.',
      ],
      tips: [
        'The pelvic curl at the top matters more than how high the knees go.',
        'When 20 reps get easy, straighten your legs or hold a dumbbell between your feet.',
        'Lower your legs more slowly than you raise them.',
      ],
    },
  },
};
