import type { CwiczenieEn } from './typy';

export const cwiczenia: Record<string, CwiczenieEn> = {
  'bench-press-barbell': {
    name: 'Barbell Bench Press',
    content: {
      steps: [
        'Lie on the bench with your eyes under the bar and your feet planted firmly on the floor.',
        'Grip the bar overhand slightly wider than shoulder width, retract your shoulder blades and arch your back slightly.',
        'Unrack the bar and hold it over your shoulders with straight arms.',
        'Breathe in and slowly lower the bar to your lower chest, keeping your elbows at about 45–70° to your torso.',
        'Drive the bar up powerfully and slightly back toward your head, breathing out at the top.',
      ],
      mistakes: [
        'Bouncing the bar off your chest — takes work away from the muscles and stresses the sternum.',
        'Elbows flared at 90° to the torso — overloads the shoulder joints.',
        'Lifting your glutes off the bench — shortens the range of motion and overloads the lower back.',
        'Loose shoulder blades — the shoulders roll forward and the chest loses its stable base.',
      ],
      tips: [
        'For heavy sets, use a spotter or set the safety bars at chest height.',
        'Imagine pulling the bar apart — it helps keep your shoulder blades tight and your elbows in the right position.',
        'Pick a weight that lets you pause the bar on your chest for a split second without losing tension.',
      ],
    },
  },
  'incline-bench-press-barbell': {
    name: 'Incline Barbell Bench Press',
    content: {
      steps: [
        'Set the bench back to 30–45° and lie down so the bar is above your eyes.',
        'Grip the bar overhand slightly wider than shoulder width, retract your shoulder blades and plant your feet firmly on the floor.',
        'Unrack the bar and hold it over your upper chest with straight arms.',
        'Breathe in and lower the bar under control to your upper chest, just below the collarbones.',
        'Press the bar up until it is over your shoulders, breathing out at the end of the movement.',
      ],
      mistakes: [
        'Bench angle too steep — the exercise turns into a shoulder press.',
        'Lowering the bar to the middle of the chest — the bar path becomes unnatural and stresses the shoulders.',
        'Lifting your glutes off the seat — changes the angle and takes work away from the upper chest.',
      ],
      tips: [
        'A 30° angle usually works the upper chest best with less shoulder involvement.',
        'Start with a weight 10–20% lighter than on the flat bench.',
      ],
    },
  },
  'decline-bench-press-barbell': {
    name: 'Decline Barbell Bench Press',
    content: {
      steps: [
        'Set the bench to a decline, lock your legs under the pads and lie down with your eyes under the bar.',
        'Grip the bar overhand slightly wider than shoulder width and retract your shoulder blades.',
        'Unrack the bar, ideally with a spotter’s help, and hold it over your lower chest.',
        'Breathe in and slowly lower the bar to your lower chest, keeping your elbows under control.',
        'Press the bar up until your arms are straight, breathing out.',
      ],
      mistakes: [
        'Lowering the bar toward your neck — a dangerous bar path that puts heavy stress on the shoulders.',
        'Lowering too fast — the weight is hard to control in a head-down position.',
        'Legs not securely locked in — your body slides off the bench during the set.',
      ],
      tips: [
        'Don’t overdo the decline — 15–30° is enough.',
        'For heavier sets, ask for a spot when unracking and racking the bar.',
      ],
    },
  },
  'bench-press-dumbbell': {
    name: 'Dumbbell Bench Press',
    content: {
      steps: [
        'Sit on the bench with the dumbbells resting on your thighs, then lie back, bringing them up over your chest.',
        'Hold the dumbbells over your shoulders with straight arms, retract your shoulder blades and plant your feet on the floor.',
        'Breathe in and lower the dumbbells in an arc to the sides of your chest until you feel a stretch in your pecs.',
        'Press the dumbbells up, bringing them slightly together, and breathe out.',
        'At the end of the set, lower the dumbbells to your thighs and sit up instead of dropping them to the sides.',
      ],
      mistakes: [
        'Lowering the dumbbells too deep — overstretches the front of the shoulders.',
        'Clanking the dumbbells together at the top — you lose muscle tension and control of the weight.',
        'Elbows at shoulder height — overloads the shoulder joints.',
      ],
      tips: [
        'Dumbbells allow a greater range of motion than a barbell, but only go as deep as your shoulders are comfortable.',
        'Slightly rotated dumbbells (palms partly facing each other) are often easier on the shoulders.',
      ],
    },
  },
  'incline-bench-press-dumbbell': {
    name: 'Incline Dumbbell Press',
    content: {
      steps: [
        'Set the bench back to 30–45° and sit with the dumbbells resting on your thighs.',
        'Lie back and bring the dumbbells up over your upper chest, retracting your shoulder blades.',
        'Breathe in and lower the dumbbells in an arc to the sides of your upper chest.',
        'Press the dumbbells up, bringing them slightly together, and breathe out.',
        'After the set, lower the dumbbells to your thighs before sitting up.',
      ],
      mistakes: [
        'Bench angle too steep — the front delts take over the work.',
        'Arching your back hard — turns the incline press into a flat press.',
        'No control at the bottom — the dumbbells drift out to the sides and overload the shoulders.',
      ],
      tips: [
        'Keep your forearms vertical throughout — it makes it easier to transfer force into the dumbbells.',
        'A one-second pause at the bottom works the upper chest harder.',
      ],
    },
  },
  'chest-fly-dumbbell': {
    name: 'Dumbbell Fly',
    content: {
      steps: [
        'Lie on a flat bench with the dumbbells over your chest, palms facing each other.',
        'Bend your elbows slightly and keep that angle throughout the movement.',
        'Breathe in and open your arms in a wide arc to the sides until you feel a stretch in your chest.',
        'Breathe out and bring the dumbbells back along the same arc, as if hugging a barrel.',
        'Stop just before the dumbbells touch, keeping tension in your chest.',
      ],
      mistakes: [
        'Straightening and bending your elbows during the movement — the exercise turns into a press.',
        'Lowering the dumbbells below shoulder level — puts excessive stress on the shoulder joints.',
        'Too much weight — makes it hard to keep a constant elbow angle and stay in control.',
      ],
      tips: [
        'Choose lighter dumbbells than for pressing — here the stretch and the mind-muscle connection matter most.',
        'Move slowly, about 2–3 seconds on the way down.',
      ],
    },
  },
  'cable-crossover': {
    name: 'Cable Crossover',
    content: {
      steps: [
        'Set the pulleys to the high position, grab the handles and stand in the middle with one foot slightly forward.',
        'Lean your torso slightly forward, bend your elbows and open your arms to the sides.',
        'Breathe out and bring your hands together in an arc down and in front of you, to navel or hip height.',
        'Hold for a second and squeeze your pecs hard.',
        'Breathe in and slowly open your arms back to the starting position, controlling the pull of the cables.',
      ],
      mistakes: [
        'Pulling the weight with your arms and bending your elbows — the work shifts to the triceps and shoulders.',
        'Swinging your torso — momentum replaces the work of the chest muscles.',
        'Bringing your arms back too far — overstretches the front of the shoulders.',
      ],
      tips: [
        'Changing the pulley height emphasizes different parts of the chest: high-to-low for the lower chest, low-to-high for the upper chest.',
        'You can cross your hands at the end of the movement to extend the contraction.',
      ],
    },
  },
  'chest-press-machine': {
    name: 'Chest Press (Machine)',
    content: {
      steps: [
        'Adjust the seat so the handles are at mid-chest height.',
        'Sit down, press your back against the pad, retract your shoulder blades and grab the handles.',
        'Breathe out and push the handles forward without fully locking your elbows.',
        'Breathe in and slowly return until you feel a stretch in your chest, without resting the weight on the stack.',
      ],
      mistakes: [
        'Seat set too low or too high — the work shifts to the shoulders or triceps.',
        'Lifting your back off the pad — reduces stability and chest engagement.',
        'Snapping your elbows into lockout — overloads the elbow joints.',
      ],
      tips: [
        'The machine is a good choice for beginners and for safely taking sets to failure.',
        'Control the return phase for 2–3 seconds.',
      ],
    },
  },
  'pec-deck': {
    name: 'Pec Deck (Butterfly)',
    content: {
      steps: [
        'Adjust the seat so the handles or pads are at chest height.',
        'Sit with your back against the pad and grab the handles with slightly bent elbows.',
        'Breathe out and bring your arms together in front of you in a wide arc.',
        'Hold for a second and squeeze your pecs.',
        'Breathe in and slowly return to the position where you feel a stretch in your chest.',
      ],
      mistakes: [
        'Going too far back — overloads the front of the shoulder joints.',
        'Rolling your shoulders forward — the work shifts from the chest to the shoulders.',
        'Jerking the weight — you lose control and the mind-muscle connection.',
      ],
      tips: [
        'Keep your chest up and your shoulder blades retracted throughout the set.',
        'Pick a weight that lets you pause in the fully contracted position without bouncing.',
      ],
    },
  },
  'push-up': {
    name: 'Push-Up',
    content: {
      steps: [
        'Place your hands on the floor slightly wider than shoulder width and extend your legs in line with your torso.',
        'Brace your abs and glutes so your body forms a straight line from head to heels.',
        'Breathe in and lower your chest toward the floor, keeping your elbows about 45° from your torso.',
        'Stop just above the floor without losing tension.',
        'Breathe out and push up until your arms are straight, keeping your body in a straight line.',
      ],
      mistakes: [
        'Sagging hips — overloads the lower back.',
        'Raised hips — shortens the range of motion and takes load off the chest.',
        'Elbows flared wide — puts excessive stress on the shoulder joints.',
        'Partial range of motion — makes the exercise less effective.',
      ],
      tips: [
        'Easier version: push-ups with your hands on a bench or from your knees.',
        'Harder version: feet elevated or a slow 3-second descent.',
      ],
    },
  },
  'dips-chest': {
    name: 'Chest Dip',
    content: {
      steps: [
        'Grab the parallel bars, press up until your arms are straight and stabilize your body.',
        'Lean your torso slightly forward, then bend your knees and cross your legs behind you.',
        'Breathe in and lower yourself slowly until your upper arms are roughly parallel to the floor.',
        'Breathe out and press back up, keeping your torso leaning forward.',
      ],
      mistakes: [
        'Going too deep — puts excessive stress on the front of the shoulders.',
        'Upright, vertical torso — the work shifts mainly to the triceps.',
        'Swinging and bouncing at the bottom — you lose control of the movement.',
      ],
      tips: [
        'Only go as deep as your shoulders feel comfortable.',
        'Easier version: band-assisted or machine-assisted dips; harder version: weighted with a dip belt.',
      ],
    },
  },
  'bench-press-smith': {
    name: 'Smith Machine Bench Press',
    content: {
      steps: [
        'Position the bench under the Smith machine so the bar comes down to your lower chest.',
        'Lie down, grip the bar slightly wider than shoulder width and retract your shoulder blades.',
        'Unhook the bar by rotating your wrists and hold it over your chest.',
        'Breathe in and lower the bar under control to your chest.',
        'Breathe out and press the bar up, then lock it on the hooks after the set.',
      ],
      mistakes: [
        'Bench in the wrong position — the fixed bar path forces your shoulders into an unnatural position.',
        'Bouncing the bar off your chest — takes work away from the muscles and stresses the sternum.',
        'Forgetting to set the safety stops — no protection if you reach muscular failure.',
      ],
      tips: [
        'Set the safety stops just below the lowest position of the bar so you can safely train to failure.',
        'The Smith machine stabilizes the movement, so you can focus on feeling your chest work.',
      ],
    },
  },
  'deadlift-barbell': {
    name: 'Deadlift (Barbell)',
    content: {
      steps: [
        'Stand with your feet hip-width apart and the bar over your mid-foot.',
        'Hinge at the hips and bend your knees, grip the bar just outside your knees and set a flat back.',
        'Take a deep breath into your belly, brace your torso and pull the bar into your legs.',
        'Stand up, keeping the bar close to your legs and extending your hips and knees at the same time.',
        'At the top, lock out your hips without leaning back.',
        'Lower the bar along the same path, pushing your hips back first and then bending your knees.',
      ],
      mistakes: [
        'Rounding your back — significantly increases the load on the spine.',
        'Bar drifting away from your legs — lengthens the lever and overloads the lower back.',
        'Straightening your knees too early — the movement turns into a stiff-legged bend and stresses the lower back.',
        'Hyperextending the lower back at the top — puts unnecessary stress on the spine.',
      ],
      tips: [
        'Control the range of motion and keep a neutral spine on every rep, and increase the weight gradually.',
        'Think about pushing the floor away with your legs rather than pulling the bar with your arms.',
        'For heavier sets, you can use a mixed grip or straps.',
      ],
    },
  },
  'pull-up': {
    name: 'Pull-Up',
    content: {
      steps: [
        'Grab the bar overhand slightly wider than shoulder width and hang with straight arms.',
        'Brace your abs and pull your shoulder blades down before you start the movement.',
        'Breathe out and pull yourself up, driving your elbows down, until your chin is over the bar.',
        'Breathe in and lower yourself slowly until your arms are fully straight.',
      ],
      mistakes: [
        'Swinging and kicking your legs — momentum replaces the work of the back muscles.',
        'Partial range of motion — you limit the work of the lats.',
        'Jutting your chin forward and shrugging your shoulders to your ears — strains the neck.',
      ],
      tips: [
        'Easier version: band-assisted pull-ups, the assisted pull-up machine or negatives only.',
        'Harder version: weighted pull-ups with a dip belt.',
        'Think about pulling your elbows into your pockets rather than pulling with your arms.',
      ],
    },
  },
  'chin-up': {
    name: 'Chin-Up',
    content: {
      steps: [
        'Grab the bar underhand at shoulder width and hang with straight arms.',
        'Brace your abs and pull your shoulder blades down.',
        'Breathe out and pull yourself up until your chin is over the bar.',
        'Breathe in and lower yourself slowly until your arms are fully straight.',
      ],
      mistakes: [
        'Swinging and kipping your hips — momentum replaces the work of the muscles.',
        'Not straightening fully at the bottom — shortens the range of motion.',
        'Grip too narrow — can overload the wrists and elbows.',
      ],
      tips: [
        'The underhand grip works the biceps more, so it is often easier than the overhand grip.',
        'Easier version: band-assisted or negatives only; harder version: weighted with a dip belt.',
      ],
    },
  },
  'lat-pulldown': {
    name: 'Lat Pulldown',
    content: {
      steps: [
        'Adjust the pads so they lock your thighs in place and sit under the cable.',
        'Grab the bar overhand wider than shoulder width and lean your torso back slightly.',
        'Pull your shoulder blades down, then breathe out and pull the bar to your upper chest.',
        'Hold briefly and squeeze your lats.',
        'Breathe in and slowly guide the bar up until your arms are fully straight.',
      ],
      mistakes: [
        'Pulling the bar behind your head — forces the shoulders and neck into an unfavorable position.',
        'Leaning back hard — the movement turns into a row driven by momentum.',
        'Pulling with your arms only — the work shifts to the biceps instead of the back.',
      ],
      tips: [
        'Imagine your hands are hooks and you are pulling down with your elbows.',
        'Control the return of the bar for 2–3 seconds.',
      ],
    },
  },
  'lat-pulldown-close': {
    name: 'Close-Grip Lat Pulldown',
    content: {
      steps: [
        'Attach a close-grip handle (triangle or V-bar) and sit with your thighs under the pads.',
        'Grab the handle with a neutral grip and lean your torso back slightly.',
        'Breathe out and pull the handle to your upper chest, keeping your elbows close to your body.',
        'Hold briefly, pulling your shoulder blades down and back.',
        'Breathe in and slowly return until your arms are fully straight.',
      ],
      mistakes: [
        'Leaning back too far — the work shifts to the lower back.',
        'Shrugging your shoulders at the bottom — works the traps instead of the lats.',
        'Cutting the range short at the top — you lose the stretch in your back muscles.',
      ],
      tips: [
        'The close-grip handle allows a greater range of motion and a strong stretch at the top.',
        'Drive your elbows toward your hips, not backward.',
      ],
    },
  },
  'bent-over-row-barbell': {
    name: 'Bent Over Row (Barbell)',
    content: {
      steps: [
        'Stand with your feet hip-width apart and grip the bar overhand slightly wider than shoulder width.',
        'Hinge your torso to about 45°, pushing your hips back and bending your knees slightly, with a flat back.',
        'Breathe in, brace your abs and pull the bar to your lower stomach.',
        'Squeeze your shoulder blades together at the top, then breathe out.',
        'Lower the bar under control until your arms are fully straight, holding the hinged position.',
      ],
      mistakes: [
        'Rounding your back — increases the load on the spine.',
        'Standing up on every rep — momentum replaces the work of the back muscles.',
        'Jerking the bar — you lose control and muscle tension.',
      ],
      tips: [
        'Control the range of motion and keep a neutral spine, and pick a weight that lets your torso stay still.',
        'An underhand grip works the biceps and lower lats more.',
      ],
    },
  },
  'row-dumbbell': {
    name: 'Single-Arm Dumbbell Row',
    content: {
      steps: [
        'Place the knee and hand of one side on the bench, with the other foot on the floor.',
        'Grab the dumbbell with your free hand and set your back flat, parallel to the floor.',
        'Breathe out and pull the dumbbell toward your hip, keeping your elbow close to your body.',
        'Pause at the top and squeeze your shoulder blade.',
        'Breathe in and slowly lower the dumbbell until your arm is fully straight.',
      ],
      mistakes: [
        'Twisting your torso as you lift — momentum replaces the work of the back.',
        'Pulling the dumbbell to your shoulder instead of your hip — the biceps take over and the back works less.',
        'Rounding your back — stresses the spine.',
      ],
      tips: [
        'Imagine you are pulling with your elbow and your hand is just holding the dumbbell.',
        'Let your shoulder blade move forward at the bottom to stretch the muscle more.',
      ],
    },
  },
  'seated-cable-row': {
    name: 'Seated Cable Row',
    content: {
      steps: [
        'Sit at the low cable, place your feet on the platform and bend your knees slightly.',
        'Grab the handle, straighten your back and keep your torso upright.',
        'Breathe out and pull the handle to your stomach, keeping your elbows close to your body.',
        'Squeeze your shoulder blades together and hold for a second.',
        'Breathe in and straighten your arms, letting your shoulder blades move forward slightly, without rounding your back.',
      ],
      mistakes: [
        'Rocking your torso back and forth — momentum replaces the work of the back muscles.',
        'Rounding your lower back — overloads the spine.',
        'Shrugging your shoulders to your ears — works the traps instead of the back muscles.',
      ],
      tips: [
        'Your torso can lean slightly at the end of the movement, but don’t use it to jerk the weight.',
        'Different handles (close, wide) emphasize different parts of the back.',
      ],
    },
  },
  't-bar-row': {
    name: 'T-Bar Row',
    content: {
      steps: [
        'Straddle the T-bar and grab the handle with both hands.',
        'Hinge your torso to about 45°, push your hips back and bend your knees slightly.',
        'Breathe in, brace your abs and pull the weight toward your chest or stomach.',
        'Squeeze your shoulder blades together at the top and breathe out.',
        'Lower the weight under control, keeping your back flat.',
      ],
      mistakes: [
        'Rounding your back — increases the load on the spine.',
        'Standing up on every rep — the movement turns into jerking.',
        'Too much weight — shortens the range of motion and takes work away from the back muscles.',
      ],
      tips: [
        'Control the range of motion and keep a neutral spine throughout the set.',
        'Use smaller plates to increase the range of motion.',
      ],
    },
  },
  'machine-row': {
    name: 'Seated Row (Machine)',
    content: {
      steps: [
        'Adjust the seat so the handles are at lower-chest height.',
        'Sit down, rest your chest against the pad and grab the handles.',
        'Breathe out and pull the handles, driving your elbows back and squeezing your shoulder blades together.',
        'Hold for a second in the fully contracted position.',
        'Breathe in and slowly straighten your arms without resting the weight on the stack.',
      ],
      mistakes: [
        'Lifting your chest off the pad — the movement turns into rocking your torso.',
        'Shrugging your shoulders to your ears — works the traps instead of the back muscles.',
        'Cutting the range of motion short — limits the work of the back muscles.',
      ],
      tips: [
        'The machine works well for finishing sets because it stabilizes your torso.',
        'Focus on moving your shoulder blades, not just your arms.',
      ],
    },
  },
  'straight-arm-pulldown': {
    name: 'Straight-Arm Pulldown',
    content: {
      steps: [
        'Attach a bar or rope to the high cable and face the machine.',
        'Grab the handle, step back and lean your torso slightly forward with a flat back.',
        'With your elbows slightly bent, breathe out and pull the handle down in an arc to your thighs.',
        'Hold and squeeze your lats.',
        'Breathe in and slowly guide the handle up to head height.',
      ],
      mistakes: [
        'Bending and straightening your elbows — the movement turns into a triceps pushdown.',
        'Swinging your torso — momentum replaces the work of the back.',
        'Too much weight — makes it impossible to keep your arms straight and stay in control.',
      ],
      tips: [
        'A good exercise for learning to feel your lats working before pull-ups.',
        'Think about pressing the bar into your thighs with your elbows, not your hands.',
      ],
    },
  },
  'back-extension': {
    name: 'Back Extension (Hyperextension)',
    content: {
      steps: [
        'Adjust the bench so the top edge of the pads is just below your hips, and lock your feet under the rollers.',
        'Cross your arms over your chest or hold a weight against your chest.',
        'Breathe in and slowly lower your torso, keeping your back straight.',
        'Breathe out and raise your torso until it is in line with your legs, squeezing your glutes.',
      ],
      mistakes: [
        'Hyperextending at the top — puts excessive stress on the lower back.',
        'Swinging your torso forcefully — momentum replaces the work of the muscles and stresses the spine.',
        'Pads set too high — limits the range of motion and the work of the hips.',
      ],
      tips: [
        'Finish the movement in a straight line with your legs and control the range of motion on every rep.',
        'Harder version: hold a plate against your chest.',
      ],
    },
  },
  'shrug-barbell': {
    name: 'Barbell Shrug',
    content: {
      steps: [
        'Stand tall, holding the bar overhand at shoulder width with straight arms.',
        'Brace your abs and keep your head in a neutral position.',
        'Breathe out and raise your shoulders straight up toward your ears.',
        'Hold for a second at the top.',
        'Breathe in and slowly lower your shoulders to a full stretch.',
      ],
      mistakes: [
        'Rolling your shoulders — doesn’t increase muscle work, but stresses the joints.',
        'Bending your elbows — works the biceps instead of the traps.',
        'Pushing your head forward — strains the neck.',
      ],
      tips: [
        'With heavy weights, use straps so your grip doesn’t limit the set.',
        'A pause at the top gives a better mind-muscle connection than fast reps.',
      ],
    },
  },
  'shrug-dumbbell': {
    name: 'Dumbbell Shrug',
    content: {
      steps: [
        'Stand tall with the dumbbells at your sides, palms facing your thighs.',
        'Brace your abs and keep your head in a neutral position.',
        'Breathe out and raise your shoulders straight up toward your ears.',
        'Hold for a second at the top.',
        'Breathe in and slowly lower your shoulders to a full stretch.',
      ],
      mistakes: [
        'Rolling your shoulders — doesn’t increase muscle work, but stresses the joints.',
        'Bending your elbows — works the biceps instead of the traps.',
        'Reps too fast — you lose tension at the top.',
      ],
      tips: [
        'Dumbbells allow a more natural movement path than a barbell.',
        'With heavy weights, use straps.',
      ],
    },
  },
  'overhead-press-barbell': {
    name: 'Overhead Press (OHP)',
    content: {
      steps: [
        'Stand with your feet hip-width apart and rest the bar on the front of your shoulders.',
        'Grip the bar slightly wider than shoulder width, with your elbows slightly in front of the bar.',
        'Breathe in and brace your abs and glutes to stabilize your torso.',
        'Press the bar straight overhead, moving your head back slightly to let it pass.',
        'At the top, push your head through under the bar and breathe out.',
        'Lower the bar under control to the front of your shoulders.',
      ],
      mistakes: [
        'Leaning your torso back too far — overloads the lower back.',
        'Pressing the bar in front of your head instead of over it — lengthens the lever and stresses the shoulders.',
        'Using your legs to help — the exercise turns into a push press.',
      ],
      tips: [
        'Control the range of motion and don’t force the overhead position if your shoulders become uncomfortable.',
        'Squeeze your glutes throughout the set so you don’t arch your back.',
      ],
    },
  },
  'shoulder-press-dumbbell': {
    name: 'Seated Dumbbell Shoulder Press',
    content: {
      steps: [
        'Sit on a bench with the back upright and raise the dumbbells to shoulder height.',
        'Turn your palms forward or slightly inward, with your elbows slightly in front of your torso.',
        'Breathe out and press the dumbbells overhead, bringing them toward each other.',
        'Breathe in and slowly lower the dumbbells to shoulder height.',
      ],
      mistakes: [
        'Lifting your back off the pad — overloads the lower back.',
        'Lowering the dumbbells too deep — puts excessive stress on the shoulder joints.',
        'Clanking the dumbbells together at the top — you lose muscle tension.',
      ],
      tips: [
        'Control the range of motion and only go as low as your shoulders allow.',
        'Keeping your elbows slightly forward is usually easier on the joints.',
      ],
    },
  },
  'arnold-press': {
    name: 'Arnold Press',
    content: {
      steps: [
        'Sit on a bench with back support and hold the dumbbells in front of you at shoulder height, palms facing your face, elbows in front of your torso.',
        'Breathe out and press the dumbbells up while rotating your palms outward.',
        'At the top, your palms should face forward with your arms almost straight.',
        'Breathe in and lower the dumbbells, rotating in the opposite direction back to the starting position.',
      ],
      mistakes: [
        'Rotating too fast — you lose control and tension in the shoulders.',
        'Leaning your torso back — overloads the lower back.',
        'Too much weight — prevents a smooth rotation and full range of motion.',
      ],
      tips: [
        'Use lighter dumbbells than for a regular press.',
        'Move smoothly and steadily, without pausing between the phases of the rotation.',
      ],
    },
  },
  'lateral-raise-dumbbell': {
    name: 'Dumbbell Lateral Raise',
    content: {
      steps: [
        'Stand tall with the dumbbells at your sides and bend your elbows slightly.',
        'Stand upright with your chest up and brace your abs.',
        'Breathe out and raise the dumbbells out to the sides to shoulder height, leading with your elbows.',
        'Hold briefly at the top.',
        'Breathe in and slowly lower the dumbbells back to the starting position.',
      ],
      mistakes: [
        'Swinging your torso — momentum replaces the work of the side delts.',
        'Raising the dumbbells above shoulder height — works the traps instead of the shoulders.',
        'Too much weight — shortens the range of motion and takes away control of the movement.',
      ],
      tips: [
        'Choose light dumbbells and focus on a controlled tempo.',
        'Imagine pushing the dumbbells out to the sides, not up.',
      ],
    },
  },
  'lateral-raise-cable': {
    name: 'Cable Lateral Raise',
    content: {
      steps: [
        'Set the pulley to the lowest position and stand side-on to the machine.',
        'Grab the handle with the hand farther from the pulley and hold on to the machine with the other hand.',
        'Breathe out and raise your arm out to the side to shoulder height, with a slightly bent elbow.',
        'Hold briefly at the top.',
        'Breathe in and slowly lower your arm, without letting the weight drop onto the stack.',
      ],
      mistakes: [
        'Leaning your torso — momentum replaces the work of the shoulder.',
        'Shrugging your shoulder to your ear — works the trap instead of the shoulder.',
        'Jerking at the start of the movement — you lose the constant tension the cable provides.',
      ],
      tips: [
        'The cable keeps tension throughout the entire range of motion, including at the bottom.',
        'Run the cable behind your back or in front of you to change the working angle.',
      ],
    },
  },
  'front-raise-dumbbell': {
    name: 'Dumbbell Front Raise',
    content: {
      steps: [
        'Stand tall with the dumbbells in front of your thighs, palms facing your body.',
        'Brace your abs and bend your elbows slightly.',
        'Breathe out and raise the dumbbells in front of you to shoulder height.',
        'Hold briefly at the top.',
        'Breathe in and slowly lower the dumbbells back to the starting position.',
      ],
      mistakes: [
        'Swinging your torso — momentum replaces the work of the front delts.',
        'Raising the dumbbells well above shoulder height — works the traps and stresses the joints.',
        'Too much weight — forces you to lean back.',
      ],
      tips: [
        'You can alternate arms to make it easier to keep your torso still.',
        'The front delts work hard during presses, so light weights are usually enough.',
      ],
    },
  },
  'reverse-fly-dumbbell': {
    name: 'Bent Over Reverse Fly (Dumbbell)',
    content: {
      steps: [
        'Stand with your feet hip-width apart and hinge your torso almost parallel to the floor with a flat back.',
        'Hold the dumbbells under your chest, palms facing each other, elbows slightly bent.',
        'Breathe out and raise the dumbbells out to the sides to shoulder height.',
        'Hold briefly, feeling your rear delts working.',
        'Breathe in and slowly lower the dumbbells back to the starting position.',
      ],
      mistakes: [
        'Shrugging your shoulders toward your ears — the traps take over and your neck tenses up.',
        'Raising your torso during the set — momentum replaces the work of the shoulders.',
        'Rounding your back — increases the load on the spine.',
      ],
      tips: [
        'Easier version: do the exercise with your chest supported on an incline bench.',
        'Choose light dumbbells — the rear delts are a small muscle.',
      ],
    },
  },
  'face-pull': {
    name: 'Face Pull',
    content: {
      steps: [
        'Attach a rope to the cable at face height and grab the ends with your palms facing each other and thumbs toward you.',
        'Step back so your arms are straight and the rope is taut.',
        'Breathe out and pull the rope toward your face, pulling its ends apart.',
        'At the end of the movement, rotate your arms outward so your hands end up next to your ears.',
        'Breathe in and slowly straighten your arms back to the starting position.',
      ],
      mistakes: [
        'Leaning back — momentum replaces the work of the shoulders.',
        'Dropping your elbows below your shoulders — the work shifts to the back muscles.',
        'Too much weight — prevents full external rotation.',
      ],
      tips: [
        'Keep your elbows high, at shoulder height or above.',
        'A good exercise for posture and shoulder health — use a moderate weight.',
      ],
    },
  },
};
