# Neo Rome street walk, 17 Dec 2026 (text of artifact d4024ec5-02c0-4348-ac7f-dd40facea04e)

Per-section scores, faults with positions and ideas: street-walk-2026-12-17.json

Neo Rome street walk
From above it is Neo Rome. At eye height it is still mostly Rome.
Sixteen walkers covered the showcase city on 17 December 2026, one per 800 m section, on foot with the game's own collision. They took about 300 screenshots by day and night.
The skyline, hills and density work. What is missing is the punk: technology patched onto old stone where people live. It scored 2 out of 5 in 14 of the 16 sections, level with finish as the weakest mark.
A4 from the air: dense, vertical, exactly the idea
The same stair on foot: blank blocks between blank walls
What makes a good ancientpunk city
My view, with how the city scores on each today. The scores are the walkers' judgement, averaged over 16 sections; 3 means fine.
Five refinements, in the order I would do them
First, fix what breaks the illusion everywhere
These are small code changes that improve every street at once. All six were fixed on 17 December in the walk-fixes version.
Red arcades standing in alleys. You asked for no columns there. The portico code skips alleys, but the Stacked insulae gallery arcade never got the same test (30-rome-lot.js, line 352). Confirmed in the code.
Night streets. Roads go pure black, while lamp cones look solid and fill the whole screen when you step into one. The cone has no fade near the camera. Confirmed in the code.
Stairs that jolt you. Corrected after the walk: an earlier version said the main stairs in A4 and D4 could not be climbed. They can. The walkers went straight up and met a terrace, and my first search was too strict. The real fault was the ground jumping under your feet, on 184 streets.
Street-name signs are mirrored. "VIA LATA" reads backwards. Confirmed up close in two sections.
You see through walls when you walk close to them. Likely because the player has no body width and the camera sits too near.
Grand stair treads sink into a grey ramp, and one row of columns in A3 hangs 1 to 2 m above the pavement.

A1: an arcade pier in an alley, on a black road
B2: standing inside a lamp cone
A3: the grand stair
Give the poor hills their own way of building
The favelas use the same clean insulae as the flat city, only on a slope. That goes against your own rule that technology is strongest where life is hardest.
All 16 walkers, without seeing each other's notes, proposed some form of the same idea: pipes, water and power being tapped. I would make that one shared kit. A main runs up each stair street, and every house taps it with its own crooked branch, valve, meter and tank, with a lamp where it enters the door. The same kit can appear sparsely in middling quarters and not at all in the rich ones.
D1: the best bones for it, a stair falling to the sea
D4: looking down the favela at night
B2: signs and automata, the thickest story per metre
Let people live in the big structures
The viaduct, retaining walls, stair terraces and megastructure are the most original things in the city, and nobody lives in them. Fill some lower arches with brick rooms, workshops and hoists, and leave the great arches open.
The megastructure needs people first. Its inner streets are recorded in the code, but the crowd system never reads them, so all the levels visited were empty. The bridge avenue also ends on a blank buttress instead of an arch.
B4: a superb viaduct with no life in it
B1: the avenue arrives at a blank pier
B1: the neon core, over an empty plaza
Give the sea and river a working edge
Where the city meets water it mostly stops short of it. The coast is lawn with one path, and the quays are wide blank paving. Boat vaults in the quay wall, cranes, fish stalls, tide wheels and moored barges would turn the weakest strip into one of the strongest.
C1: the seafront today
C2: the river quay
A1: the harbour
Make the landmarks arrive
Rome works through contrast: a cramped alley, then suddenly something enormous. Several landmarks here are hidden, or show a blank back.
The triumphal way ends on a fountain and two apartment blocks, with the forum basilica unseen about 100 m behind.
The market hall in D3 is walled in on its entrance side, and the honorary column stands behind a house.
The capitol is a doorless podium on empty paving. The colossus stands on a block with apartment windows.
The amphitheatre is the best place in the city, but its seats are empty and nothing in the streets announces it.

B3: where the triumphal way should show the forum
C4: the arena at night, best shot of the walk
C1: the market hall interior already works
.atlas{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:30px;align-items:start;margin-top:20px}@media(max-width:640px){.atlas{grid-template-columns:minmax(0,1fr)}}
.map{position:relative;aspect-ratio:1;background:url("band" id="walk">
Walk it section by section
Pick a section. Each position can be copied and pasted into the game to stand in the same spot. Causes marked "likely" have not been tested.
Section notes are as the walkers wrote them. Where they say a stair is blocked, it can usually be climbed by weaving round the terraces. How it was done: the walkers used a copy of the version published at 17:14 that day, at High graphics, drawn without a graphics card. Each walker saw a sample of its section, not every street. Some shots were spoiled by starting inside a building and were left out.
