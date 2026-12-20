import type { CwiczenieEn } from './typy';

export const cwiczenia: Record<string, CwiczenieEn> = {
  'shoulder-press-machine': {
    name: 'Shoulder Press (Machine)',
    content: {
      steps: [
        'Set the seat height so the handles are between shoulder and ear height.',
        'Sit down, rest your back and head against the pad, and plant your feet flat on the floor.',
        'Grip the handles and keep your elbows slightly in front of your torso, not in line with your shoulders.',
        'Exhale and press the handles up until your arms are almost straight.',
        'Inhale and slowly lower the handles to the starting position, keeping your muscles under tension.',
      ],
      mistakes: [
        'Lifting your back off the pad — turns the movement into an incline press and loads the lower back.',
        'Fully locking out your elbows at the top — takes tension off the shoulders and stresses the elbow joints.',
        'Setting the seat too high — the handles start too low, which forces an excessive range of motion and puts needless stress on the shoulder joints.',
        'Dropping the weight — slamming the plates means losing control and raises the risk of injury.',
      ],
      tips: [
        'The machine guides the bar path, so it is a good choice for safely training to muscular failure.',
        'Lower the weight over 2–3 seconds to better feel the front and side delts working.',
      ],
    },
  },
  'upright-row': {
    name: 'Upright Row',
    content: {
      steps: [
        'Stand tall with feet hip-width apart and grip the barbell overhand, slightly wider than shoulder width.',
        'Hold the bar in front of your thighs, brace your abs and pull your shoulder blades down.',
        'Exhale and pull the bar up close to your body, raising your elbows higher than your wrists.',
        'Stop when your elbows are roughly at shoulder height.',
        'Inhale and slowly lower the bar to the starting position.',
      ],
      mistakes: [
        'Grip too narrow — increases internal rotation of the shoulders and the risk of overloading them.',
        'Raising the bar higher than your shoulders — can cause shoulder impingement and joint pain.',
        'Swinging your torso — shifts the work to your back and legs instead of your shoulders.',
        'Keeping the bar far from your body — loads the lower back and reduces control.',
      ],
      tips: [
        'Think about leading with your elbows, not your hands — you will feel the side delts better.',
        'If your shoulders feel uncomfortable, shorten the range or switch to dumbbell lateral raises.',
      ],
    },
  },
  'bicep-curl-barbell': {
    name: 'Bicep Curl (Barbell)',
    content: {
      steps: [
        'Stand tall with feet hip-width apart and grip the barbell underhand at shoulder width.',
        'Keep your upper arms by your sides, elbows slightly in front of your hips, shoulder blades pulled back.',
        'Exhale and curl the bar in an arc toward your chest.',
        'Squeeze your biceps hard at the top without pushing your elbows forward.',
        'Inhale and slowly lower the bar until your arms are almost fully extended.',
      ],
      mistakes: [
        'Swinging your torso — shifts the work from the biceps to the back and increases the risk of injury.',
        'Pushing your elbows forward — brings in the front delts and shortens the biceps’ work.',
        'Lowering the bar without control — you lose the eccentric phase and stress the tendons.',
        'Partial range of motion — limits the stimulus for the muscle.',
      ],
      tips: [
        'If a straight bar bothers your wrists, use an EZ bar.',
        'Choose a weight that lets you complete every rep without leaning back.',
      ],
    },
  },
  'bicep-curl-dumbbell': {
    name: 'Bicep Curl (Dumbbell)',
    content: {
      steps: [
        'Stand tall holding dumbbells, arms by your sides, palms facing forward.',
        'Brace your abs and keep your elbows close to your sides.',
        'Exhale and curl the dumbbells toward your shoulders.',
        'Pause briefly at the top and squeeze your biceps.',
        'Inhale and slowly lower the dumbbells until your arms are almost fully extended.',
      ],
      mistakes: [
        'Swinging your torso — shifts the work from the biceps to the back and increases the risk of injury.',
        'Moving your elbows away from your torso — reduces biceps involvement in favour of the shoulders.',
        'Lowering too fast — you lose the most valuable phase of the movement.',
      ],
      tips: [
        'You can start with palms facing your thighs and rotate them outward as you curl (supination).',
        'Alternate arms to focus better on each one.',
      ],
    },
  },
  'hammer-curl': {
    name: 'Hammer Curl',
    content: {
      steps: [
        'Stand tall holding dumbbells, thumbs pointing forward, palms facing each other.',
        'Keep your elbows by your sides and your shoulders pulled down.',
        'Exhale and curl, keeping a neutral grip throughout the movement.',
        'Raise the dumbbells to shoulder height and pause briefly.',
        'Inhale and slowly lower the dumbbells to the starting position.',
      ],
      mistakes: [
        'Swinging your torso — shifts the work to the back and takes load off the arms.',
        'Rotating your wrists during the movement — turns it into a regular curl and reduces brachioradialis work.',
        'Pushing your elbows forward — shortens the range and brings in the shoulders.',
      ],
      tips: [
        'This exercise heavily works the brachialis and forearms, so it complements classic curls well.',
        'For a different stimulus, you can curl the dumbbells diagonally across your body toward the opposite shoulder.',
      ],
    },
  },
  'preacher-curl': {
    name: 'Preacher Curl',
    content: {
      steps: [
        'Set the preacher bench seat so your armpits rest against the top edge of the pad.',
        'Grip the barbell underhand at shoulder width and lay the backs of your upper arms flat on the pad.',
        'Exhale and curl the bar toward your shoulders.',
        'Stop just before your forearms reach vertical so you don’t lose tension.',
        'Inhale and slowly lower the bar until your arms are almost straight.',
      ],
      mistakes: [
        'Dropping into full extension — puts heavy stress on the biceps tendon and the elbow joint.',
        'Lifting your arms off the pad — lets you cheat with your shoulders.',
        'Weight too heavy — forces swinging and shortens the range of motion.',
      ],
      tips: [
        'Control the bottom of the movement — that is where the biceps is most stretched and most prone to overload.',
        'An EZ bar reduces strain on the wrists.',
      ],
    },
  },
  'incline-curl-dumbbell': {
    name: 'Incline Dumbbell Curl',
    content: {
      steps: [
        'Set the bench to about 45–60 degrees and sit down with your back and head against it.',
        'Let your arms hang straight down with the dumbbells, palms facing forward.',
        'Exhale and curl, keeping your elbows pointing down and still.',
        'Squeeze your biceps at the top without pushing your elbows forward.',
        'Inhale and slowly lower the dumbbells until the biceps is fully stretched.',
      ],
      mistakes: [
        'Pushing your elbows forward — reduces the biceps stretch, which is the main benefit of this variation.',
        'Lifting your back off the bench — turns the movement into torso swinging.',
        'Weight too heavy — in the stretched position it risks overloading the front of the shoulder.',
      ],
      tips: [
        'Use lighter dumbbells than for standing curls — the incline position is noticeably harder.',
        'Pause for a second at the bottom to feel the muscle stretch.',
      ],
    },
  },
  'cable-curl': {
    name: 'Cable Curl',
    content: {
      steps: [
        'Set the pulley to its lowest position and attach a straight or EZ bar.',
        'Grip the bar underhand at shoulder width, stand close to the machine and brace your abs.',
        'Exhale and curl, keeping your elbows by your sides.',
        'Pause at the top and squeeze your biceps hard.',
        'Inhale and slowly lower the bar without letting the weight drop onto the stack.',
      ],
      mistakes: [
        'Leaning back — shifts the work to the back and lower back.',
        'Standing too far from the machine — changes the cable angle and pulls your arms forward.',
        'Moving your elbows away from your torso — reduces biceps work.',
      ],
      tips: [
        'The cable keeps constant tension through the whole range, so it works well at the end of an arm workout.',
        'You can use a rope attachment to do a hammer variation.',
      ],
    },
  },
  'concentration-curl': {
    name: 'Concentration Curl',
    content: {
      steps: [
        'Sit on a bench with your legs spread wide and hold a dumbbell in one hand.',
        'Rest the back of your upper arm against your inner thigh, arm hanging down.',
        'Exhale and curl the dumbbell toward your shoulder.',
        'Pause at the top and squeeze your biceps hard.',
        'Inhale and slowly lower the dumbbell until your arm is almost fully extended.',
      ],
      mistakes: [
        'Helping with your torso — straightening your back as you lift takes load off the biceps.',
        'Lifting your arm off your thigh — you lose the stability that is the point of this exercise.',
        'Tempo too fast — limits your feel for the muscle.',
      ],
      tips: [
        'A slow tempo and a pause at the top help you focus on one biceps at a time.',
        'Start the set with your weaker arm, then do the same number of reps with the other.',
      ],
    },
  },
  'triceps-pushdown': {
    name: 'Triceps Pushdown',
    content: {
      steps: [
        'Attach a straight or EZ bar to the high pulley and grip it overhand at shoulder width.',
        'Stand close to the machine, lean your torso slightly forward and pin your elbows to your sides.',
        'Exhale and straighten your arms, pushing the bar down to your thighs.',
        'Squeeze your triceps hard at the bottom without moving your elbows.',
        'Inhale and slowly let your forearms come back up to about 90 degrees or slightly higher.',
      ],
      mistakes: [
        'Moving your elbows away from your torso — brings in the shoulders and chest instead of the triceps.',
        'Leaning over the bar and pushing with your body weight — shortens the triceps’ work.',
        'Letting the bar come up too high — your elbows rise and you lose tension.',
      ],
      tips: [
        'Imagine your elbows are pinned to your sides — only your forearms move.',
        'Choose a weight that lets you keep your torso still until the last rep.',
      ],
    },
  },
  'triceps-pushdown-rope': {
    name: 'Triceps Rope Pushdown',
    content: {
      steps: [
        'Attach a rope to the high pulley and grip its ends with a neutral grip.',
        'Stand close to the machine, lean your torso slightly forward and pin your elbows to your sides.',
        'Exhale and straighten your arms, pushing the rope down.',
        'At the bottom, spread the rope ends apart and squeeze your triceps hard.',
        'Inhale and slowly return to the starting position, keeping your elbows in place.',
      ],
      mistakes: [
        'Moving your elbows forward and back — brings in the shoulders and reduces triceps work.',
        'Not spreading the rope at the bottom — you miss the strongest contraction of the muscle.',
        'Weight too heavy — forces you to lean over and push the rope down with your body weight.',
      ],
      tips: [
        'The rope lets your wrists move naturally, so it is more comfortable if your elbows bother you.',
        'Pause briefly at the bottom to better feel the lateral head of the triceps.',
      ],
    },
  },
  'skullcrusher': {
    name: 'Skullcrusher',
    content: {
      steps: [
        'Lie on a flat bench and grip the barbell (preferably an EZ bar) overhand at shoulder width.',
        'Straighten your arms and angle them slightly back toward your head, so the bar is over your eyes, not your chest.',
        'Inhale and bend your elbows, lowering the bar just behind your head, not onto your forehead.',
        'Keep your elbows pointing at the ceiling and don’t let them flare out.',
        'Exhale and straighten your arms, returning to the starting position.',
      ],
      mistakes: [
        'Flaring your elbows out — reduces triceps work and stresses the elbow joints.',
        'Moving at the shoulder joint — turns the exercise into a press and takes load off the triceps.',
        'Lowering too fast — risks hitting yourself with the bar and overloading the elbows.',
      ],
      tips: [
        'Start with a light weight and control the range — if your elbows hurt, shorten the movement.',
        'Lowering the bar behind your head stretches the long head of the triceps more.',
      ],
    },
  },
  'overhead-triceps-extension': {
    name: 'Overhead Triceps Extension (Dumbbell)',
    content: {
      steps: [
        'Sit on a bench with back support or stand firmly, and hold one dumbbell with both hands under the top plate.',
        'Raise the dumbbell overhead with your arms straight, elbows pointing forward.',
        'Inhale and bend your elbows, lowering the dumbbell behind your head.',
        'Go down until you feel a clear triceps stretch, without flaring your elbows.',
        'Exhale and straighten your arms, returning overhead.',
      ],
      mistakes: [
        'Flaring your elbows out — reduces triceps work and stresses the shoulders.',
        'Arching your lower back — increases pressure on the spine.',
        'Range of motion too small — you lose the stretch on the long head of the triceps.',
      ],
      tips: [
        'Brace your abs and glutes to keep your back neutral.',
        'You can do the exercise one-handed with a lighter dumbbell to improve control.',
      ],
    },
  },
  'overhead-triceps-cable': {
    name: 'Overhead Cable Triceps Extension',
    content: {
      steps: [
        'Attach a rope to a low or mid pulley and grip its ends with both hands.',
        'Turn your back to the machine, step forward and lean your torso slightly, arms overhead.',
        'Inhale and let your elbows bend until you feel the triceps stretch.',
        'Exhale and straighten your arms forward and up, keeping your elbows in place.',
        'Slowly return to the stretched position, controlling the weight.',
      ],
      mistakes: [
        'Dropping your elbows as you extend — turns the movement into shoulder work.',
        'Arching your back — overloads the lower back.',
        'Weight too heavy — the cable pulls your arms back and stresses the shoulders.',
      ],
      tips: [
        'A split stance gives a more stable position than standing with feet level.',
        'The cable provides constant tension, so a slow tempo gives a good mind-muscle connection here.',
      ],
    },
  },
  'close-grip-bench-press': {
    name: 'Close-Grip Bench Press',
    content: {
      steps: [
        'Lie on a flat bench, pull your shoulder blades together and plant your feet firmly on the floor.',
        'Grip the barbell overhand at shoulder width or slightly narrower.',
        'Unrack the bar and, inhaling, lower it to your lower chest with your elbows close to your torso.',
        'Touch your chest lightly without bouncing the bar.',
        'Exhale and press the bar up until your arms are straight.',
      ],
      mistakes: [
        'Grip too narrow — overloads the wrists and elbows with no extra benefit.',
        'Flaring your elbows out — shifts the work to the chest and stresses the shoulders.',
        'Bouncing the bar off your chest — reduces control and increases the risk of injury.',
      ],
      tips: [
        'For heavier sets, use a spotter or set the rack’s safety bars.',
        'Think about pressing your elbows into your sides — this increases triceps involvement.',
      ],
    },
  },
  'dips-triceps': {
    name: 'Triceps Dip',
    content: {
      steps: [
        'Grip the parallel bars, straighten your arms and lift your body, keeping your torso as upright as possible.',
        'Pull your shoulder blades down and point your elbows back.',
        'Inhale and bend your elbows, lowering your body until your shoulders are level with your elbows or just below them.',
        'Exhale and push yourself up until your arms are straight.',
        'For the weighted version, hang the weight from a dip belt and keep it steady.',
      ],
      mistakes: [
        'Going too deep — puts heavy stress on the front of the shoulders.',
        'Leaning your torso far forward — shifts the work to the chest.',
        'Shrugging your shoulders toward your ears — reduces stability and stresses the shoulder joints.',
        'Swinging your legs — makes the movement harder to control.',
      ],
      tips: [
        'Control the range — go only as low as your shoulders allow without discomfort.',
        'If it is too hard, use an assisted dip machine or a resistance band.',
      ],
    },
  },
  'bench-dips': {
    name: 'Bench Dip',
    content: {
      steps: [
        'Sit on the edge of a bench and place your hands next to your hips, fingers pointing forward.',
        'Move your hips in front of the bench, with your legs straight or bent at the knees.',
        'Inhale and bend your elbows, lowering your hips close to the bench.',
        'Go down until your elbows reach about 90 degrees, pointing them back.',
        'Exhale and push yourself up until your arms are straight.',
      ],
      mistakes: [
        'Going too deep — puts heavy stress on the front of the shoulders.',
        'Moving your hips far from the bench — increases pressure on the shoulder joints.',
        'Flaring your elbows out — reduces triceps work.',
      ],
      tips: [
        'Bent legs make it easier; feet up on a second bench make it harder.',
        'Keep your back close to the bench throughout the movement.',
      ],
    },
  },
  'wrist-curl': {
    name: 'Wrist Curl',
    content: {
      steps: [
        'Sit on a bench and rest your forearms on your thighs or the bench, wrists over the edge.',
        'Grip the barbell underhand at shoulder width.',
        'Lower your wrists, letting the bar roll slightly down to your fingers.',
        'Curl your fingers and flex your wrists, raising the bar as high as possible.',
        'Slowly return to the starting position, controlling the weight.',
      ],
      mistakes: [
        'Lifting your forearms off the support — brings the biceps and shoulders into the movement.',
        'Weight too heavy — shortens the range and stresses the wrists.',
        'Jerky tempo — increases the risk of overloading the tendons.',
      ],
      tips: [
        'Do higher reps (12–20) at a steady tempo.',
        'The overhand (reverse) version strengthens the wrist extensors and complements this variation well.',
      ],
    },
  },
  'farmers-walk': {
    name: 'Farmer’s Walk',
    content: {
      steps: [
        'Place heavy dumbbells beside your feet, squat down with a straight back and grip them firmly.',
        'Stand up by extending your hips and knees, keeping your arms straight at your sides.',
        'Pull your shoulder blades back, brace your abs and look straight ahead.',
        'Walk with short, controlled steps, breathing calmly and evenly.',
        'When the planned time is up, stop and set the dumbbells down by bending your legs.',
      ],
      mistakes: [
        'Hunching or leaning to the side — overloads the spine.',
        'Steps too long — make the dumbbells swing and throw off your balance.',
        'Picking up the dumbbells with a rounded back — increases the risk of a lower-back injury.',
      ],
      tips: [
        'Choose a weight you can hold for the whole time without loosening your grip.',
        'Log the duration of each walk and gradually increase it or add weight.',
      ],
    },
  },
  'squat-barbell': {
    name: 'Squat (Barbell)',
    content: {
      steps: [
        'Set the barbell in the rack at shoulder height, step under it and rest it on your upper traps.',
        'Unrack the bar, take two steps back and set your feet slightly wider than your hips, toes turned out a little.',
        'Take a deep breath, brace your abs and start the movement by pushing your hips back and bending your knees.',
        'Descend at least until your thighs are parallel to the floor, keeping your knees in line with your toes.',
        'Exhale and drive up, pressing your whole feet into the floor.',
      ],
      mistakes: [
        'Knees caving inward — overloads the knee joints.',
        'Rounding your back at the bottom — increases the risk of spinal injury.',
        'Heels lifting off the floor — shifts the weight to your toes and upsets your balance.',
        'Not bracing your abs — your torso leans too far forward and loses stability.',
      ],
      tips: [
        'Squat only as deep as you can while keeping your back neutral.',
        'For heavy sets, set the rack’s safety bars at the right height.',
        'Imagining spreading the floor apart with your feet helps keep your knees out.',
      ],
    },
  },
  'front-squat': {
    name: 'Front Squat',
    content: {
      steps: [
        'Rest the barbell on your front delts close to your neck, and hold it with your fingertips or with crossed arms.',
        'Raise your elbows high and forward so the bar sits securely.',
        'Take a deep breath, brace your abs and squat down, keeping your torso as upright as possible.',
        'Go below parallel if your mobility allows.',
        'Exhale and drive up, keeping your elbows high.',
      ],
      mistakes: [
        'Dropping your elbows — the bar slides forward and your back rounds.',
        'Heels lifting off — upsets your balance and stresses the knees.',
        'Knees caving inward — overloads the knee joints.',
      ],
      tips: [
        'If your wrists lack mobility, use a cross-arm grip or lifting straps.',
        'Shoes with a raised heel make it easier to keep your torso upright.',
      ],
    },
  },
  'goblet-squat': {
    name: 'Goblet Squat',
    content: {
      steps: [
        'Hold a dumbbell vertically with both hands under the top plate and keep it against your chest.',
        'Set your feet slightly wider than your hips, toes turned out a little.',
        'Inhale and squat down, guiding your elbows between your knees.',
        'Keep your torso upright and your heels on the floor.',
        'Exhale and drive up to full extension.',
      ],
      mistakes: [
        'Moving the dumbbell away from your chest — pulls your torso forward and loads your back.',
        'Knees caving inward — overloads the knee joints.',
        'Rounding your back at the bottom — reduces stability.',
      ],
      tips: [
        'This is a good exercise for learning the squat pattern before moving to a barbell.',
        'A short pause at the bottom improves control and mobility.',
      ],
    },
  },
  'leg-press': {
    name: 'Leg Press',
    content: {
      steps: [
        'Sit in the leg press and rest your back and glutes against the pad.',
        'Place your feet shoulder-width apart on the platform, roughly in the middle.',
        'Release the safety catches and, inhaling, lower the platform by bending your knees.',
        'Go down to about 90 degrees at the knees, or as low as you can while keeping your hips on the pad.',
        'Exhale and press the platform away without locking your knees at full extension.',
      ],
      mistakes: [
        'Hips lifting off the pad at the bottom — rounds the lower back and overloads the spine.',
        'Locking your knees at the top — shifts the load onto the joints.',
        'Knees caving inward — overloads the knee joints.',
        'Heels lifting off the platform — shifts the weight to your toes and knees.',
      ],
      tips: [
        'Feet higher on the platform work the glutes and hamstrings more; lower — the quads.',
        'Always lock the safety catches after a set before getting off the machine.',
      ],
    },
  },
  'hack-squat': {
    name: 'Hack Squat (Machine)',
    content: {
      steps: [
        'Rest your back against the machine’s pad with your shoulders under the shoulder pads.',
        'Set your feet shoulder-width apart in the middle of the platform, toes turned out a little.',
        'Release the safety catches and, inhaling, squat down with control.',
        'Descend at least until your thighs are parallel to the platform, keeping your knees in line with your toes.',
        'Exhale and drive up, pressing through your whole foot.',
      ],
      mistakes: [
        'Lifting your back off the pad — increases the load on the lower back.',
        'Knees caving inward — overloads the knee joints.',
        'Locking your knees at the top — takes tension off the muscles and stresses the joints.',
      ],
      tips: [
        'Placing your feet lower on the platform works the quads harder, but keep your heels down.',
        'Control the range — go only as low as your knees allow without discomfort.',
      ],
    },
  },
  'leg-extension': {
    name: 'Leg Extension',
    content: {
      steps: [
        'Adjust the backrest so the machine’s pivot point is level with your knees.',
        'Rest the roller pad just above your ankles and grip the handles by the seat.',
        'Exhale and straighten your legs, raising the pad to full extension.',
        'Pause briefly at the top and squeeze your quads hard.',
        'Inhale and slowly lower the weight without letting the plates hit the stack.',
      ],
      mistakes: [
        'Jerking and kicking your legs up — loads the knee joints instead of the muscles.',
        'Lifting your glutes off the seat — shortens the quads’ work.',
        'Misaligned pivot point — creates an awkward movement path and pressure on the knees.',
      ],
      tips: [
        'Lowering slowly over 2–3 seconds improves your feel for the muscle.',
        'Choose a weight that lets you pause at the top on every rep.',
      ],
    },
  },
  'bulgarian-split-squat': {
    name: 'Bulgarian Split Squat',
    content: {
      steps: [
        'Stand facing away from a bench, about one big step in front of it, and rest the top of your back foot on it.',
        'Hold dumbbells with your arms hanging down, brace your abs and straighten your torso.',
        'Inhale and lower your hips, bending your front knee.',
        'Go down until your back knee is just above the floor and your front thigh is roughly parallel to it.',
        'Exhale and drive up, pushing through the heel of your front foot.',
      ],
      mistakes: [
        'Step too short — your knee travels far past your toes and stresses the joint.',
        'Front knee caving inward — overloads the knee joint.',
        'Pushing off with your back leg — reduces the work of the front leg.',
      ],
      tips: [
        'A slight forward lean works the glutes more; an upright torso — the quads.',
        'Start without weight to master your balance.',
      ],
    },
  },
  'lunge-dumbbell': {
    name: 'Lunge (Dumbbell)',
    content: {
      steps: [
        'Stand tall with dumbbells at your sides, feet hip-width apart.',
        'Take a big step forward with one leg, keeping your torso upright.',
        'Inhale and lower your hips until both knees are bent to about 90 degrees.',
        'Stop your back knee just above the floor and keep your front knee in line with your toes.',
        'Exhale, push off with your front leg and return to the starting position.',
      ],
      mistakes: [
        'Step too short — your knee travels far past your toes and stresses the joint.',
        'Banging your back knee on the floor — risks a knee injury.',
        'Leaning your torso forward — reduces stability and overloads your back.',
      ],
      tips: [
        'You can alternate legs or do all reps on one leg first.',
        'Reverse lunges are easier on the knees than forward lunges.',
      ],
    },
  },
  'walking-lunge': {
    name: 'Walking Lunge',
    content: {
      steps: [
        'Stand tall with dumbbells at your sides and brace your abs.',
        'Take a big step forward and, inhaling, lower your hips until your back knee is just above the floor.',
        'Exhale, push off with your front leg and bring your back leg forward.',
        'Immediately take the next step with the other leg, continuing to walk.',
        'Keep a steady rhythm and an upright torso throughout the set.',
      ],
      mistakes: [
        'Steps too short — your knees travel past your toes and stress the joints.',
        'Swaying your torso side to side — reduces stability and control.',
        'Dropping your back knee onto the floor — risks injury.',
      ],
      tips: [
        'Count reps for each leg separately.',
        'At first you can practise without dumbbells to master your balance.',
      ],
    },
  },
  'romanian-deadlift': {
    name: 'Romanian Deadlift',
    content: {
      steps: [
        'Stand tall holding the barbell overhand at shoulder width, feet hip-width apart.',
        'Bend your knees slightly and pull your shoulder blades back, keeping your back neutral.',
        'Inhale and push your hips back, keeping the bar close to your thighs and shins.',
        'Stop when you feel a strong stretch in your hamstrings, usually around mid-shin.',
        'Exhale, drive your hips forward and return to standing.',
      ],
      mistakes: [
        'Rounding your back — shifts the load onto the spine and risks injury.',
        'Bending your knees too much — turns the exercise into a conventional deadlift.',
        'Letting the bar drift away from your legs — increases leverage and the load on your lower back.',
      ],
      tips: [
        'Think about pushing your hips back rather than lowering the bar down.',
        'Range depends on flexibility — go only as low as you can with a neutral spine.',
      ],
    },
  },
  'romanian-deadlift-dumbbell': {
    name: 'Romanian Deadlift (Dumbbell)',
    content: {
      steps: [
        'Stand tall holding dumbbells in front of your thighs, feet hip-width apart.',
        'Bend your knees slightly and pull your shoulder blades back.',
        'Inhale and push your hips back, keeping the dumbbells close to your legs.',
        'Go down until you feel a strong hamstring stretch, with your back neutral.',
        'Exhale, drive your hips forward and return to standing.',
      ],
      mistakes: [
        'Rounding your back — shifts the load onto the spine and risks injury.',
        'Letting the dumbbells drift away from your legs — increases the load on your lower back.',
        'Bending your knees too much — reduces the work of the hamstrings.',
      ],
      tips: [
        'Dumbbells let you position your hands freely, which can be more comfortable than a barbell.',
        'The single-leg variation works stability and the glutes harder.',
      ],
    },
  },
  'lying-leg-curl': {
    name: 'Lying Leg Curl',
    content: {
      steps: [
        'Adjust the machine so the roller pad sits just above your heels and your knees line up with the pivot point.',
        'Lie face down, grip the handles and press your hips into the bench.',
        'Exhale and bend your legs, pulling the pad toward your glutes.',
        'Pause at the top and squeeze your hamstrings.',
        'Inhale and slowly lower the weight until your legs are almost straight.',
      ],
      mistakes: [
        'Lifting your hips off the bench — shifts the work to your lower back.',
        'Jerking the weight — reduces muscle work and stresses the knees.',
        'Partial range of motion — limits the stimulus for the hamstrings.',
      ],
      tips: [
        'Lower the weight more slowly than you lift it, e.g. over 3 seconds.',
        'Keep your feet in one comfortable position for the whole set — pulling your toes up does not build more muscle.',
      ],
    },
  },
  'seated-leg-curl': {
    name: 'Seated Leg Curl',
    content: {
      steps: [
        'Adjust the backrest so your knees are level with the machine’s pivot point.',
        'Rest your lower calves, just above your heels, on the lower pad and lower the upper pad onto your thighs just above your knees.',
        'Grip the handles and, exhaling, bend your legs, pulling the pad under the seat.',
        'Pause briefly in the end position and squeeze your hamstrings.',
        'Inhale and slowly return to the straight-leg position, controlling the weight.',
      ],
      mistakes: [
        'Thigh pad not tight enough — your thighs lift and the movement loses stability.',
        'Jerking the weight — shifts the load onto the knee joints.',
        'Returning too fast — you lose the eccentric phase.',
      ],
      tips: [
        'Leaning your torso slightly forward increases the hamstring stretch.',
        'This is a good option if lying leg curls bother your lower back.',
      ],
    },
  },
  'hip-thrust': {
    name: 'Hip Thrust (Barbell)',
    content: {
      steps: [
        'Sit on the floor with your back to a bench and rest the bottom edges of your shoulder blades against it.',
        'Roll the barbell (with a pad) over your hip crease and hold it with both hands.',
        'Place your feet hip-width apart so your shins are vertical at the top.',
        'Exhale, drive your hips up to a straight line from shoulders to knees and squeeze your glutes hard.',
        'Inhale and slowly lower your hips without resting the bar on the floor.',
      ],
      mistakes: [
        'Hyperextending your lower back at the top — loads the spine instead of the glutes.',
        'Feet too far or too close — the work shifts to the hamstrings or the quads.',
        'Tilting your head back — encourages arching your back.',
      ],
      tips: [
        'Look straight ahead and tuck your chin slightly to keep your spine neutral.',
        'Hold the top position for 1–2 seconds to strengthen the glute contraction.',
      ],
    },
  },
  'glute-bridge': {
    name: 'Glute Bridge',
    content: {
      steps: [
        'Lie on your back, bend your knees and place your feet flat, hip-width apart.',
        'Rest your arms along your torso, palms on the floor.',
        'Exhale and drive your hips up, squeezing your glutes.',
        'At the top, form a straight line from shoulders to knees and pause briefly.',
        'Inhale and slowly lower your hips to the floor.',
      ],
      mistakes: [
        'Arching your back at the top — loads the lower back instead of the glutes.',
        'Pushing through your toes — shifts the work to the quads.',
        'Knees drifting apart or caving in — reduces the stability of the movement.',
      ],
      tips: [
        'To make it harder, do it on one leg or with weight on your hips.',
        'Push through your heels and focus on squeezing your glutes, not on how high you lift.',
      ],
    },
  },
};
