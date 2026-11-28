# Rootward — Implement an Autonomous Ecosystem in Cave0

## Goal

Implement a small but fully autonomous ecosystem in the existing **Cave0** level of **Rootward (Kaplay + JavaScript)**.

The ecosystem must contain several interconnected animal species that interact through feeding, hunting, hiding, exploration, and competition for resources.

**The most important requirement: the ecosystem must live independently of the hero's presence or actions.**

Animals must independently search for food, hunt, avoid danger, rest, navigate, hide in burrows, and interact with other organisms.

The hero does not control the ecosystem. Instead, the player observes natural behavioral patterns and uses them to survive, navigate, and solve environmental puzzles.

**CRITICAL REQUIREMENT: The entire solution must be extremely optimized for CPU usage, memory, and FPS. Rootward targets desktop and mobile browsers, including devices with 120 Hz displays. Stable frame times take priority over simulation complexity.**

Before implementation, inspect the existing codebase, creature systems, Cave0 geometry, collision handling, navigation, water, available sprites, and the existing Huggy-Wuggy implementation.

Reuse existing functionality whenever possible. Do not rewrite unrelated systems.

---

## 1. Cave Geometry: Multiple Inhabited Underground Corridors

The ecosystem must primarily occupy the lower part of Cave0, beneath the lake.

### Required modifications

1. Redesign the existing lowest corridor directly underneath the lake.
2. Create **one additional fully explorable corridor below the existing one**.
3. Both corridors must become irregular natural cave environments rather than long horizontal tunnels.
4. Add hills, slopes, descents, ledges, depressions, vertical transitions, small gaps, and floating platforms.
5. Connect the two corridors through several natural passages that allow the hero and appropriately sized creatures to move between them.
6. **A third, even deeper corridor is optional** if it genuinely improves ecological connections, animal movement, or exploration. Do not add it merely to increase map size.

All corridors must remain part of the existing Cave0 level, not separate game levels.

### Geometry requirements

- Use the existing modular platform and collision geometry systems.
- Preserve the established Cave0 art style and `art_style_cave0.md`.
- Use natural soil, stone, roots, small plants, damp ground, burrows, and cracks.
- Include floating platforms suitable for player jumps and climbing creatures.
- Provide interconnected alternative routes where appropriate.
- Avoid unreachable areas, broken collision geometry, and accidental progression blockers.
- Maintain connectivity with the existing cave above the lake.

**These corridors should be believable natural habitats, not empty tunnels populated with NPCs.**

Different areas should contain appropriate food sources, shelters, vegetation, damp soil, and animal migration routes.

---

## 2. Ecosystem Species

Use the existing sprite assets. First verify the actual filenames, sprite structure, and available independently animated body parts.

| Species | Assets | Initial population |
|---|---|---|
| Regular aphid | `aphid_no_light.png` | Many, approximately 25–40 |
| Bioluminescent aphid | `aphid_light.png` | Many, approximately 8–15 |
| Earthworm | `word.png` (verify; possibly `worm.png`) | Approximately 7 |
| Woodlouse | `woodlouse.png` | Approximately 7 |
| Sighted newt | `triton_eyes.png` | 1 |
| Blind newt | `triton_no_eyes.png` | 1 |
| Cockroach | Locate existing asset | Approximately 4–8 |
| Huggy-Wuggy | Existing implementation and assets | One individual in Cave0 |

Population counts must be configurable.

The two newts may travel between the lower corridors through suitable burrow networks and passages. They do not need to remain in fixed locations.

Huggy-Wuggy is not restricted to the lower corridors. It can roam throughout accessible Cave0, leave the ecosystem area, and eventually return.

Do not create a second Huggy-Wuggy when it returns.

---

## 3. Food Web and Resources

Implement these ecological relationships:

- **Aphids:** feed on suitable plants.
- **Earthworms:** consume organic matter in damp soil.
- **Woodlice:** consume aphids and available organic debris.
- **Cockroaches:** search for organic debris and suitable small food sources.
- **Sighted newt:** hunts aphids, exposed earthworms, and vulnerable woodlice.
- **Blind newt:** hunts earthworms, aphids, and vulnerable woodlice detected through vibrations or physical contact.
- **Huggy-Wuggy:** the apex predator, hunting newts, cockroaches, woodlice, other suitable animals, and the hero.

A woodlouse curled into a hard ball is protected against newt predation.

An exposed woodlouse overturned onto its back is vulnerable.

Allow diet preferences to be configurable per species, but do not add arbitrary exceptions solely to force puzzle outcomes.

### Ecological resources

Implement a lightweight resource model:

- Plant food for aphids.
- Organic debris for worms, woodlice, and cockroaches.
- Damp soil as a preferred worm habitat.
- Suitable resting and hiding areas.
- Slow regeneration of available resources.

Do not implement detailed biochemistry, bacteria, or photosynthesis.

A few numerical resource values updated infrequently are sufficient.

Animals should change their behavior when resources become scarce.

---

## 4. Autonomous AI: Needs, Perception, and Memory

**Do not hardcode creature behavior as predefined sequences designed around the hero.**

Each animal must maintain its own internal state:

- Hunger and satiety.
- Energy or fatigue.
- Fear and perceived danger.
- Current behavioral goal.
- Last known food or threat location.
- Known shelters and feeding locations.
- Current physical state.

Use lightweight **Utility AI**, prioritized finite-state machines, or a similarly efficient event-driven approach.

Behavior must support:

- Foraging.
- Hunting.
- Feeding.
- Escaping.
- Hiding.
- Resting.
- Exploring.
- Returning to shelter.
- Reacting to physical contact.

### Core principles

1. Internal needs determine behavioral priorities.
2. Sensory abilities determine what an animal can actually detect.
3. Environmental events may change those priorities.
4. Animals remember previous detections but do not know hidden targets' exact coordinates.
5. Satiated predators do not need to attack every potential prey.
6. Frightened animals may abandon feeding to seek shelter.
7. When no urgent needs exist, animals rest or explore their local habitat.
8. Add subtle natural behavioral variation without meaningless random movement.

**No creature should perform an action solely because that action would help the player progress.**

---

## 5. Species Behavior and Animation

### 5.1. Earthworms

Earthworms live primarily inside the soil.

- Create approximately seven worms and a network of burrows visible in the soil cross-section.
- Worms must travel through actual connected tunnel paths.
- Movement should be slow, with believable stretching and contraction.
- Worms occasionally approach tunnel entrances and emerge onto the surface.
- They forage and travel between suitable soil areas.
- When threatened, they attempt to retreat into their burrows.
- Exposed worms may be caught by newts.

Worm tunnels must be visible to the player in the soil cross-section.

Use lightweight procedural body deformation, not full soft-body physics.

### 5.2. Regular and Bioluminescent Aphids

Both aphid species must share **the same locomotion and behavior system**.

- Aphids move very slowly.
- They climb small plants, stems, and individual leaves.
- They stop to feed.
- When a food source becomes depleted, they may move to another plant.
- Use the separately drawn body, leg, and antenna components where available.
- Implement lightweight inverse kinematics (IK) for their legs.
- Movement must look organic even at very low speeds.

The primary distinction of bioluminescent aphids is their glowing appendages.

Keep the glow subtle and computationally inexpensive.

There should be enough aphids to make vegetation feel inhabited.

### 5.3. Sighted Newt

- Use existing separate limb assets and IK.
- Move through short, quick bursts with pauses and natural lizard-like direction changes.
- Occasionally turn the head and inspect the surroundings.
- Detect prey and the hero using vision.
- Vision must have a maximum distance, viewing angle, and obstruction checks.
- Never see through solid terrain.
- When losing sight of a target, investigate its last known location.
- Hunt when hungry.
- Attempt to escape or hide when Huggy-Wuggy is detected.
- Rest and hide in newt burrows.

The sighted newt should be a significant danger to the hero in open areas.

An overturned, vulnerable woodlouse should be a particularly attractive prey target capable of distracting it from pursuit.

### 5.4. Blind Newt

The blind newt must not use vision.

It perceives nearby activity through ground vibrations and direct contact.

- Vibrations propagate through physically connected terrain.
- Each signal has intensity, propagation distance, and attenuation.
- Jumping and landing generate strong vibrations; walking generates weaker ones.
- Worm movement near the soil surface produces subtle vibrations.
- A blind newt can detect a worm only when the signal reaches it through connected soil with sufficient intensity.
- The hero must remain undetected while standing or moving on an isolated floating platform that does not transmit vibrations to the newt's terrain.
- The newt detects the origin of a vibration, not the exact identity or hidden coordinates of an organism.
- When a worm approaches a tunnel exit within sensing range, the newt may independently move toward that exit and wait for the worm.
- This must emerge from real sensory events, not predefined scripted encounters.

The blind newt also uses IK and has independent hunger, energy, hunting, fear, and shelter-seeking behavior.

### 5.5. Woodlouse

Woodlice are small armored animals, slightly larger than aphids.

Implement these states:

- `walking`
- `escaping`
- `curled`
- `rolling`
- `upsideDown`
- `recovering`
- `hiding`

Behavior:

- Woodlice forage, move around the cave, and seek shelter in burrows.
- When threatened by newts or other predators, they may curl into balls.
- A curled woodlouse has a hard protective shell.
- The hero can push it like a wheel simply by walking into it.
- The ball follows gravity, friction, and collision physics.
- A rolling woodlouse must not uncurl while moving.
- The hero may stand on the ball and use it as a temporary platform.
- Once stationary and safe, the woodlouse may uncurl.
- A sufficiently strong landing near an uncurled woodlouse may flip it onto its back.
- An overturned woodlouse struggles for several seconds and cannot curl.
- Newts may eat it in this vulnerable state.
- It eventually attempts to right itself.
- A curled woodlouse must not arbitrarily uncurl and flip over after every impact.

Support collisions between rolled woodlice, terrain, burrows, animals, and small obstacles.

### 5.6. Cockroaches

- Reuse existing assets and systems where possible.
- Cockroaches crawl along floors, walls, ceilings, and the undersides of floating platforms.
- They transition around corners.
- They forage for organic debris.
- They may hide in narrow cracks.
- They flee quickly when danger is detected.
- Huggy-Wuggy can catch them.

Cockroaches must function as independent ecosystem inhabitants rather than decorative NPCs.

### 5.7. Huggy-Wuggy

Preserve and integrate the existing predator implementation.

Do not unnecessarily rewrite its five-tentacle physics.

- Hunt suitable animals when hungry.
- Use directional echolocation and tactile tentacle probing.
- Ultrasound originates from the upper jaw, propagates forward within a fixed range, and may produce returning echoes.
- React rapidly to a valid ultrasonic detection of moving prey.
- Do not track undetected organisms through their actual coordinates.
- Use alternative-route navigation when prey cannot be reached directly.
- Stop emitting new ultrasound pulses while eating.
- Avoid water and withdraw tentacles upon contact.
- Climb throughout Cave0, including around floating platform contours.
- Rest or roam elsewhere after feeding.
- Leave the lower corridors and return naturally without having to remain near the hero.

Huggy-Wuggy is the apex predator.

---

## 6. Burrows and Underground Networks

Implement distinct burrow systems.

### Earthworm burrows

- Narrow branching tunnels.
- Visible in soil cross-sections.
- Represented by genuinely connected paths.
- Worms navigate within the tunnel network.
- Include exits to the surface.

### Woodlouse burrows

- Small entrances accessible to woodlice.
- Used for hiding and travel.
- May contain multiple connected exits.
- Entrance dimensions determine physical accessibility.

### Newt burrows

- Larger dark openings in the ground.
- Internal tunnels remain visually hidden.
- However, a simplified logical network must connect the entrances.
- A newt entering one burrow may eventually emerge from another connected entrance.
- Travel duration should reflect the route.

### Shared rules

- Animals cannot enter openings smaller than their bodies.
- Never teleport animals between unrelated burrows.
- Burrows provide shelter, travel routes, and population entry points.
- Rolled woodlice may fall into appropriately sized entrances.
- A curled woodlouse may act as a physical plug blocking a burrow.
- Blocked entrances force animals to find alternative connected routes where available.

Hidden burrow interiors do not need to be fully carved into collision geometry.

Use lightweight navigation graphs with visible entrances and accessibility checks.

---

## 7. Player Interactions and Emergent Puzzles

The following gameplay mechanics must arise from shared physical and behavioral rules, rather than puzzle-specific scripts.

1. The hero can jump onto a curled woodlouse to reach a higher platform.
2. The hero can roll a curled woodlouse by pushing it.
3. A strong landing near an uncurled woodlouse may overturn it, making it vulnerable to newts.
4. A sighted newt may abandon pursuit of the hero when it detects an accessible overturned woodlouse.
5. A blind newt may detect the vibration of the hero landing and investigate the location.
6. The hero can avoid blind-newt detection on vibration-isolated floating platforms.
7. The hero can observe worms moving through visible soil tunnels and anticipate where a hunting blind newt might go.
8. A curled woodlouse can block a burrow, preventing another woodlouse from escaping.
9. A newt chasing prey can become detectable to Huggy-Wuggy.
10. While Huggy-Wuggy eats captured prey, the hero may exploit its temporarily reduced scanning activity.
11. Water can protect the hero from Huggy-Wuggy's probing tentacles.
12. Aphid colonies influence woodlouse and newt movement indirectly through food availability.

**Do not implement rigid sequences such as "the hero does X, therefore the creature must always do Y."**

For example, a newt should eat an overturned woodlouse only if it actually detects it, is hungry, can reach it, and is not responding to a more urgent threat.

These interactions must also be possible without the hero.

---

## 8. Population Balance and Autonomous Simulation

The ecosystem must remain active over long gameplay sessions.

Populations should recover gradually after predation and other losses.

Do not immediately spawn a replacement after every death.

### Rules

- Each species has an initial population, preferred population range, and maximum population.
- Replacements enter after natural delays.
- Animals must enter through appropriate burrows, cracks, vegetation, or passages from neighboring areas.
- Population recovery depends on food availability and habitat suitability.
- Prevent uncontrolled population growth.
- Prevent essential species from disappearing permanently due to a few random hunting events.
- Living animals retain their individual state and location.
- Leaving the camera must never destroy an animal automatically.

Use a lightweight immigration model representing adjacent, unseen parts of the cave ecosystem.

This avoids the need for expensive reproduction, egg, and growth simulations.

---

## 9. Implementation Architecture

Separate shared ecosystem systems from species-specific behavior.

Suggested responsibilities:

- `EcosystemManager` — ecosystem state, populations, global resource management.
- `CreatureNeeds` — hunger, energy, fear.
- `CreatureAI` — action selection based on needs and events.
- `Perception` — vision, vibrations, ultrasound, contact.
- `CreatureMemory` — known locations and previous detections.
- `SurfaceNavigation` — traversal of exposed terrain surfaces.
- `BurrowNetwork` — underground route connectivity.
- `FoodResources` — plant food and organic matter.
- `CreatureMovement` — existing or species-specific locomotion.

These are logical responsibilities, not a requirement to create a separate class for each one.

Keep the implementation straightforward and maintainable.

### Events

Use events such as:

- `FoodDetected`
- `PredatorDetected`
- `VibrationDetected`
- `PhysicalContact`
- `CreatureInjured`
- `CreatureEaten`
- `FoodDepleted`
- `BurrowBlocked`
- `TargetLost`

Events provide information but must not automatically dictate identical responses across species.

Each creature decides how to react based on its internal state and abilities.

---

## 10. CRITICAL: Maximum FPS Optimization

**Every architectural decision must prioritize stable, high FPS.**

The target is minimal performance impact on Rootward, including devices with 120 Hz displays.

Do not run the entire AI and physics simulation every rendered frame.

### Update rates

Use independent subsystem frequencies:

| Subsystem | Recommended strategy |
|---|---|
| Visible creature rendering | Every frame with interpolation |
| Active creature physics | Fixed timestep, up to ~60 Hz or lower when appropriate |
| Visible creature leg IK | Only when necessary, with interpolation |
| AI decision-making | Approximately 2–10 Hz depending on activity |
| Hunger, energy, resources | Approximately 0.5–2 Hz |
| Sensory interactions | Event-driven and localized |
| Global navigation | Only when routes change |
| Distant creatures | Simplified, lower-frequency simulation |

These are starting points, not rigid rules. Tune them through profiling.

### Mandatory optimizations

- Use spatial indexing for nearby creatures, food, and collision candidates.
- Cache platform geometry, surface navigation graphs, and burrow networks.
- Avoid all-pairs creature checks every frame.
- Do not run global pathfinding every frame.
- Avoid unnecessary IK recalculation for stationary animals.
- Use cheap, infrequent updates for aphids; they remain individual creatures visually, but calculations may be grouped.
- Move underground worms along cached paths without expensive soil deformation.
- Do not simulate hidden burrow interiors as continuously active physics scenes.
- Use object pooling and reusable buffers.
- Avoid temporary allocations in hot update loops.
- Distribute creature updates across frames to prevent simultaneous CPU spikes.
- Avoid expensive shaders, particle systems, and rigid bodies for small organisms.
- Never rebuild static terrain geometry without a geometry change.
- Set strict computational budgets for AI, navigation, physics, and collision checks.

### Simulation LOD

Implement several simulation detail levels:

**Near the hero or visible:** full locomotion, IK, collisions, hunting, and visual animation.

**In adjacent regions:** simplified movement and lower-frequency AI.

**Far from the hero:** periodic needs, navigation, and important ecological events without detailed limb animation.

**Very distant or inactive regions:** inexpensive time-aggregated updates of state and meaningful ecological interactions.

Offscreen simulation must remain logically consistent.

Do not reset hunger, randomly teleport existing animals, duplicate creatures, or erase their state when they leave the camera.

### Profiling

Measure:

- Average frame time and frame-time spikes.
- Total creature simulation cost.
- AI computation cost.
- IK and physics time.
- Collision detection time.
- Navigation cost.
- Memory allocations and garbage collection.
- Overhead with multiple species active simultaneously.

Test both 60 and 120 FPS scenarios.

Do not claim 120 FPS is guaranteed on every device.

Measure actual performance on target hardware and simplify the implementation if the ecosystem causes significant frame-time degradation.

**Prefer a simpler, stable, convincing ecosystem over a complex simulation that reduces FPS.**

---

## 11. Mandatory Acceptance Tests

Validate these scenarios:

1. Every species remains active and interacts with the world without the hero.
2. Worms navigate burrows and emerge independently.
3. Aphids feed on plants and move along their leaves.
4. Newts hunt only detectable and reachable prey.
5. Blind newts do not detect the hero on a vibration-isolated platform.
6. Sighted newts cannot see through solid terrain.
7. Woodlice curl, roll, overturn, recover, and hide correctly.
8. A curled woodlouse can physically obstruct a suitable burrow.
9. Predators become satiated, rest, and interrupt hunting.
10. Huggy-Wuggy can leave the lower corridors and return without being duplicated.
11. Creatures use only physically accessible burrows and routes.
12. Populations remain within reasonable ranges without constant instantaneous spawning.
13. Both lower cave corridors are physically connected and explorable.
14. The ecosystem continues functioning outside the camera.
15. Numerous aphids, seven worms, seven woodlice, both newts, cockroaches, and Huggy-Wuggy do not cause significant frame-time spikes.

### Autonomous simulation test

Run the ecosystem for **15–20 minutes of simulated game time without the hero**.

Verify that animals independently feed, hunt, rest, enter and leave burrows, migrate between areas, and react to each other.

Repeat with different randomized initial conditions.

The resulting sequences should vary while ecological rules and population stability remain consistent.

---

## 12. Implementation Order

Implement in stages:

1. Inspect the current Cave0 level, creature systems, and available sprite assets.
2. Implement the shared system for needs, events, perception, memory, and resources.
3. Redesign the existing lower corridor and add the mandatory second corridor below it; create a third only when justified.
4. Add burrow networks and associated navigation.
5. Implement worms, both aphid types, and woodlice.
6. Implement sighted and blind newts with different sensory systems.
7. Integrate cockroaches and the existing Huggy-Wuggy predator.
8. Add population regulation and simplified offscreen simulation.
9. Validate naturally emerging gameplay interactions.
10. Profile, optimize, and run autonomous ecosystem tests.

After implementation, report:

- Modified files.
- Ecosystem architecture.
- Species-specific behavior.
- New cave corridors, burrows, and navigation.
- Population management and autonomous simulation.
- Results of hero-free simulation.
- Actual performance measurements where available.
- Known limitations.

**Do not stop at an architectural proposal. Implement the working ecosystem directly in the existing codebase.**

## Definition of Success

The lower part of Cave0 becomes an independent living world consisting of several interconnected natural cave corridors.

Worms live beneath the soil, aphids feed on plants, woodlice forage and avoid newts, newts hunt and shelter, cockroaches traverse cave surfaces, and Huggy-Wuggy roams the larger world as the apex predator.

Every species lives and interacts independently of the hero.

The hero simply observes ecological patterns and uses those discoveries to find a way deeper into the cave.

**Final priorities: autonomy, believable physics and behavior, natural ecological interactions, population stability, and the highest achievable FPS with minimal computational overhead.**