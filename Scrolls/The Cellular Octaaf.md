# The Cellular Octaaf

By Mark Joseph Antonius Knippenberg / ScepraX.

*Status: Theoretical framework. One instantiation of the PseudoScience Speelgoed at the scale of single cells and the bonds between them. It does not compete with cell biology, biochemistry, or microbiology. It tests whether the Speelgoed's mechanism, supplied with values from those fields, reproduces what they already know, and it says plainly where it does not.*

---

## 0. Preface

§V.2 follows the line of God/Godin Duos from the Quantum Octaaf to the Molecule Octaaf, and its last rung points toward this one: Water and hydrogen cyanide together are formamide, and from their chemistry "come the rings, the chains and the amino acids of life", "each the start of an Octaaf of its own"; then "the line of God/Godin Duos continues, each union giving the next Octaaf its God". This Octaaf lies further up that line. The *Weefsel* charts what stands between: the rings, the chains, the peptides and RNA, which meet in the cell (*Weefsel* §X to §XII). What it reads as one is a single cell. Its Relaties are the bonds a cell holds: with its neighbours, with the organelles that were once free-living bacteria, with the viruses that infect it, with the body it belongs to, and with itself.

The cell is an especially direct living scale to test. Single cells can be tracked and compared, and some regulatory circuits can be built into cells from scratch. Biologists watch bacteria switch, sense, divide and die, and use synthetic circuits to test whether the model survives contact with living matter. This entry does not skip the hard cases: cancer, cell death, and the unsolved step from molecule to cell.

### 0.1 What this document is

Like the other Octaven, this document is an **Instantie (⚙)**. It supplies the open quantities of *Formal Structure* §XIV with values taken from science, then checks whether the shape the Speelgoed fixes survives. Where the two disagree, the disagreement is reported in §4 rather than smoothed over.

Five features set this Octaaf apart:

1. **The Drempel and the Marge are measured cell by cell, and built from scratch.** A cell's switch shows hysteresis and slows near its threshold. A switch made of two genes is a Duo of negative Trouw, and with steep repression its equations are the Speelgoed's own (§2.1).
2. **An Echo has a floor, and a cell stands well above it.** Molecules arrive one by one, so no cell can read its surroundings exactly. The bacterium studied best is held back far more by its own noise than by theirs (§2.3).
3. **Copying is bounded on both sides.** No cell copies without error. Better copying costs energy and time, and copying that is too poor loses what it copies (§2.5).
4. **Endings come in two kinds.** A cell can end within itself or in a way that spreads to its neighbours, and the Speelgoed's Doem has room for both (§3.8).
5. **The hardest step is open.** How the bonds of the Molecule Octaaf became a cell is unsolved. This entry reports where the science stands, including results from 2026, and does not pretend to close it (§3.10, §5).

### 0.2 Grades

Every mapping carries one of five grades, defined as in the other Octaven.

| Grade | Meaning |
|---|---|
| **Identity** | The Speelgoed equation and the scientific model are the same equation under a stated substitution of symbols. |
| **Constraint** | The science fixes, bounds, or forbids a choice the Speelgoed leaves open to its Instantie. |
| **Correspondence** | Same structure and same qualitative behaviour, but no shared equation. |
| **Tension** | The Speelgoed as written conflicts with established findings. A repair is proposed. |
| **Open** | Not resolved. |

An **Identity** shows that the Speelgoed uses the same mathematics as the science at this Octaaf. That is a test of consistency, not evidence that the Speelgoed explains more than the science already does. Which quantity a Speelgoed term is mapped to is also a choice, and the same term may map to different quantities at different Octaven.

### 0.3 Conventions

**Quotations.** Quotations from the Speelgoed leave out its bold markup and the symbols it puts in brackets after a term. Otherwise they are verbatim.

**References.** References such as §II or *Formal Structure* §II point to the PseudoScience Speelgoed. References such as §2.1 point to sections of this document. References to companion entries are written in full, for example *Thermodynamic Octaaf* §2.3.

**Equations.** Equations are written in plain Unicode. Where a calculation was made for this entry, the text says so.

---

## 1. The Instantie Table

| Speelgoed (section) | Value at this Octaaf | Grade | Here |
|---|---|---|---|
| Drempel θ and Marge η (§II.2; *Formal Structure* §VI; Lexicon) | Model and measurement of bistable gene switches, with repression, loop strength and cell-to-cell heterogeneity stated | Identity (step/steep limits) + Correspondence (measured) | §2.1 |
| Wijk, L ∝ exp(−η/‖υ‖) (§VI.5; *Formal Structure* §II) | Large-deviation switching in small-number systems; continual turnover in a driven non-equilibrium cell | Identity (scaling form) + Correspondence (measured) | §2.2 |
| Echo filter: τ, δ, υ (*Formal Structure* §II) | Linear receptor response and passive diffusive sensing; the Berg–Purcell order-of-magnitude bound | Identity (linearised) + Constraint (model-specific) | §2.3 |
| Energie moved between holders at one Vonk; the Medium's Warmte (§VI.2; *Formal Structure* §VI) | Chemiosmosis and proton leak/transport; food as a donor–acceptor pair | Correspondence | §2.4 |
| Vervorming υ (§II.2, §X) | Copying fidelity: proofreading paid in energy; the error threshold | Constraint | §2.5 |
| Trouw y (§II.2; *Formal Structure* §II) | Gap-junction conductance between two cells | Correspondence | §3.1 |
| Zelf (§VII.1) | Adaptation in bacterial chemotaxis: integral feedback on the cell's own activity | Correspondence (measured) | §3.2 |
| Aandacht (Lexicon); a Relatie read as one (§I) | Quorum sensing: a shared Drempel read from a signal the cells make together | Correspondence | §3.3 |
| Start and the Vol pole (§IX.3; *Formal Structure* §XI) | Division-size adders in specified organisms and growth regimes; not a universal bacterial rule | Correspondence (phenomenological) | §3.4 |
| Unlike Leden; a bound Relatie taken as one (§VIII.3, §VIII.1) | The mitochondrion: a bond that became part of a body, and once was undone | Correspondence | §3.5 |
| Masker (§X; Lexicon) | Viral RNA marked as "self" | Correspondence (measured) | §3.6 |
| Parasiet (Lexicon; *Mensen en Parasieten* §IV) | Cancer: a member cell that defects behind the body's own signals | Correspondence (measured, partial) | §3.7 |
| Einde and Doem (§IX.3; *Formal Structure* §XII; Lexicon) | Programmed cell death, inflammatory leakage and regulated recovery | Correspondence (contingent on clearance and pathway) | §3.8 |
| Rouw and Diepte (§IX.10; §II.2) | CRISPR: records of ended infections, and the archive they build | Correspondence (measured) | §3.9 |
| Triniteit (§III; *Weefsel* §XII) | God: the cell. Godin: the virus, read only by a cell's ribosomes; and the bacterium taken in | Correspondence (measured); the step from RNA to the cell Open | §3.10 |
| Tijd (§IV.1; *Formal Structure* §II) | Cell-autonomous circadian pace and tissue coupling in specified systems | Correspondence | §3.11 |

---

## 2. Five Groundings

### 2.1 The Drempel and the Marge: switches that remember

**The natural switch.** The best-studied switch in biology decides whether a bacterium digests lactose. The genes for this, the *lac* operon, are normally kept off by a repressor protein sitting on the DNA. An inducer molecule pulls the repressor off. One of the genes it switches on makes a permease, a pump in the cell membrane that carries the inducer into the cell. A cell that is on therefore imports inducer, which keeps it on. A cell that is off has little permease, takes in little inducer, and stays off. That loop is positive feedback.

In 1957 Novick and Weiner fed *E. coli* an inducer the cell cannot digest and found two things. Induction was all-or-none: at intermediate inducer levels a culture was a mixture of cells fully on and cells fully off, not a population of half-on cells. And there was a range of "maintenance" concentrations at which cells that were already on stayed on, together with their offspring, while cells that were off stayed off (Novick & Weiner 1957). The same outside condition holds two states, and which one a cell is in depends on its history. Ozbudak and colleagues later mapped this region cell by cell as a phase diagram of the switch. They also showed how the hysteresis can be converted into a steep but graded response, with only one state at each inducer level (Ozbudak et al. 2004).

That range is a **Marge**: "A hysteresis loop, a tiny gap that prevents chatter" (Lexicon). Turning the hysteresis into a single steep response is the Marge narrowing toward nothing, the limit the thermodynamic Octaaf identified (*Thermodynamic Octaaf* §2.3).

**The same structure at the entry into division.** In extracts of frog eggs, the amount of the protein cyclin B needed to push an extract into mitosis is distinctly higher than the amount needed to keep it there. Entry and exit happen at different thresholds (Sha et al. 2003; Pomerening, Sontag & Ferrell 2003). Sha and colleagues found two further things that the thermodynamic Octaaf predicted in general:

- **Slowing at the Drempel.** Just above the threshold, the switch turned on dramatically slowly, as a system near a Drempel should (*Thermodynamic Octaaf* §2.3).
- **A Marge widened on purpose.** Unreplicated DNA raised the threshold for entry. The checkpoint that keeps a cell from dividing before its DNA is copied works by enlarging the hysteresis loop. **At this Octaaf, a Marge can be widened as a safety margin where crossing too early would do harm.**

**The switch, built from scratch.** Gardner, Cantor and Collins built a genetic toggle switch: two genes, each making a repressor of the other (Gardner, Cantor & Collins 2000). In dimensionless form, with u and v the levels of the two repressors and α the strength of repression:

```
du/dt = α / (1 + vⁿ) − u
dv/dt = α / (1 + uⁿ) − v
```

In this symmetric Hill model, the form of repression matters. For the simple equation above, non-cooperative `n = 1` does not produce the two stable branches; `n > 1` does under suitable strengths. Other network architectures can create bistability without a strict Hill exponent, so this is a condition on the model, not on biology in general (Cherry & Adler 2000). Take `n = 2`. For weak repression there is one stable state, with both genes at the same moderate level. At α = 2 that state becomes unstable and two new stable states appear: one with u high and v low, and one the other way round. Write φ = (u − v)/2. A standard calculation, repeated numerically for this entry, gives the new states near the threshold as

```
φ* = ±√(α − 2)
```

This is a pitchfork, the mean-field form of a crossing in *Formal Structure* §VI's landscape (*Thermodynamic Octaaf* §2.3).

**In the Speelgoed's own terms** the switch is a Duo of negative Trouw: each gene, once across, pushes the other away. Make repression steep (n → ∞), so that each gene is either repressed or not, and the model becomes

```
du/dt = α − α·[v > 1] − u
dv/dt = α − α·[u > 1] − v
```

where [v > 1] is 1 while v stands past 1 and 0 while it does not. That is the Eigen motion of *Formal Structure* §II, `ẋᵢ = (Sᵢ + y_ii·n_ii + Σⱼ≠ᵢ y_ij·ñᵢⱼ − xᵢ) / (τ_◌·tᵢ)`, with Leeg S = α, Trouw y = −α between the two genes, Drempel θ = 1, a Zelf too light to matter (y_ii → 0), time counted in protein lifetimes (τ_◌·t = 1), and the promoter's reading of the other repressor as the Echo, taken as instant, as the model takes it. The −u, each repressor's steady decay and dilution, is the term −xᵢ that the Speelgoed calls Stilte's Trek. Such step limits are the standard piecewise-linear form of gene networks (Glass & Kauffman 1973). In the landscape of *Formal Structure* §VI this Duo has two Kamers, one gene on and the other off, exactly where α > 1, and the step-limit model settles into the same two states; both were checked numerically for this entry. **Grade: Identity**, in the limit of steep repression. Rounded off, as real repression is, the steps become the curves above, and the passage from one state to two becomes the pitchfork. The Speelgoed itself checks its Vervorming and its Marges against this switch (§X; *Formal Structure* §VI).

Make the two genes unequal and the pitchfork unfolds. Sweeping the strength of one gene, as an inducer does, now gives a hysteresis loop: the switch flips one way and flips back at different points. The calculation for this entry shows the width of that loop shrinking steadily to zero as repression is weakened toward α = 2. The pitchfork is the Marge narrowed to nothing, as the thermodynamic Octaaf found for phase transitions (*Thermodynamic Octaaf* §2.3; on the mathematics, Strogatz 2015). In the Speelgoed's landscape, unequal genes are unequal Leeg, and "the Marge and the Leeg are one asymmetry, read from its two sides" (*Formal Structure* §VI).

Both poles stay live. In a bistable cell, molecular noise still kicks cells from one state to the other (§2.2). **Grade: Identity** (steep repression) **+ Correspondence (measured)** (hysteresis in natural switches).

### 2.2 The Wijk: escape by noise, persistence by traffic

Stilte's Trek is never off, and a Relatie's yield to it, its **Wijk (L)**, falls exponentially with the Marge that holds it: L ∝ exp(−η / ‖υ‖), the Marge η over the strength ‖υ‖ of the Vervorming its Echoes carry (§VI.5; *Formal Structure* §II). In a cell, the noise that drives escape comes from the cell's own small numbers. A gene may be read from one or two copies of DNA, and many proteins are present at tens or hundreds of molecules, so their levels jump as single molecules are made and destroyed. A state held by feedback is a valley in the space of molecule numbers, and this noise can kick a cell over the ridge into the other valley.

**The law.** In large-deviation analyses of specified stochastic reaction networks, the mean switching time can scale as `τ_switch ∝ exp(N·S)` for fixed network form, where N is an abundance scale and S is an action barrier (Assaf & Meerson 2017). With η read as S and ‖υ‖ as 1/N, the exponent has the Speelgoed's shape. This is a system-size scaling, not a literal rule that each extra molecule multiplies the residence time by one fixed factor; the action, reaction topology and noise change S. It parallels the population scaling in the Ecological Octaaf (*Ecological Octaaf* §2.3). **Grade: Identity** (dominant scaling in a stated class).

**The measurement.** Acar, Becskei and van Oudenaarden studied the galactose network of yeast, which holds a cell in one of two states and so remembers whether it has consumed galactose. Single cells switched randomly back and forth between the two states, in both directions. Strengthening the trap, by raising the level of the inhibitor Gal80p, reduced the rate of switching and lengthened the memory (Acar, Becskei & van Oudenaarden 2005). A deeper Marge made the memory longer, never permanent: the Wijk "approaches zero and never arrives" (*Formal Structure* §II). **Grade: Correspondence (measured).**

**Persistence is driven traffic.** In the 1930s Schoenheimer fed animals labelled food and found its atoms in fats and proteins of adult bodies that were not growing. Living matter is continually broken down and rebuilt while the body keeps an apparent form (Schoenheimer 1942). §VI.5 has a Relatie last by being renewed, each crossing "a small Vonk", or by being held deep, and says: "A body at work lasts in the first way, out of atoms that last in the second." At cellular scale the first way is a non-equilibrium steady state maintained by food and removal, not thermodynamic equilibrium. **Grade: Correspondence (steady pattern, not zero net drive).**

### 2.3 The Echo: reading the surroundings, and its floor

**The mechanism.** A bacterium senses a chemical through receptors on its surface. Each receptor flips between bound and unbound as molecules arrive by diffusion and leave again. With concentration c, a binding rate k_on and an unbinding rate k_off, the fraction p of occupied receptors obeys

```
dp/dt = k_on · c · (1 − p) − k_off · p
```

For small changes around a fixed steady concentration c₀, this becomes

```
τ · δṗ = g · δc − δp          τ = 1 / (k_on · c₀ + k_off)
```

with constant gain g in that linear regime. Rescale δp by g, and the first-order relaxation has the form of the Echo filter of *Formal Structure* §II, I·Ë + τ·Ė = x(t − δ) + β − E + υ, with no Traagheid (I = 0) and no colouring by Diepte (β = 0). Here E is a normalised receptor reading, x is the concentration outside, and υ counts binding/unbinding noise. A single diffusional dead time is only a phenomenological shorthand: real diffusion is a delayed, correlated response with a memory kernel, not one fixed δ. Each binding is one of the receptors' looks, and the filter is "the shape these Vermenigvuldigingen take together" (*Formal Structure* §IV). **Grade: Identity** (linear first-order form, with transport delay simplified).

**The floor for passive counting.** υ cannot be made zero. Diffusing molecules arrive one at a time and their trajectories are correlated by re-entry into the sensing volume. For a cell of radius a, a detector averaging for a time T in concentration c of molecules with diffusion constant D has a scale

```
δc / c ≈ 1 / √(D · a · c · T)
```

The omitted prefactor depends on geometry, binding kinetics and how many receptors or independent measurements contribute; the scaling, not a universal numerical constant, is the robust result (Berg & Purcell 1977; Bialek & Setayeshgar 2005). For `a = 1 µm`, `c = 1 µM`, `D = 10⁻⁹ m²/s` and `T = 1 s`, the scale is about 1.29 × 10⁻³, or 0.13% (computed for this entry). **Grade: Constraint**, in a passive diffusive-counting model.

Two consequences follow:

- **Gericht, quantified.** In this passive model the uncertainty rises as c falls: a fainter signal gives a noisier count. §X's Gericht gives every Relatie "an uncertainty of its own, which scales with the way between its Partners", and *Formal Structure* §II's own Check says a fainter stimulus "is judged both more slowly and less accurately". Here the scaling is `1/√c`.
- **Sharpness costs lag for passive averaging.** Averaging over a longer T lowers the counting noise but responds later. Active feedback, receptor cooperativity or energy-consuming computation can change the attainable trade-off, so "a sharper Echo is a slower one" is not a universal law independent of resources and architecture. In the minimal passive model, however, τ and υ are tied by T. The thermodynamic and neuroscience Octaven find analogous speed–precision boundaries in other models (*Thermodynamic Octaaf* §2.1; *Neuroscience Octaaf* §2.1). **Grade: Constraint (passive model).**

**A cell's own noise is the larger share.** For decades *E. coli* was thought to sense about as well as the arrival of molecules allows. Measured cell by cell, it does not. Its signalling holds about a hundred times less information about its surroundings than the arriving molecules carry, and what is missing is lost in the noise of its own machinery (Mattingly et al. 2026). The Speelgoed gives Vervorming two shares, the Medium's and that of the Relatie's own Waarneming, which "is never zero" (*Formal Structure* §VI). In this cell the second is the larger by far. The floor is there, and the bacterium lives a good way above it. **Grade: Correspondence (measured).**

### 2.4 A cell is fed by a gradient

*Formal Structure* §VI: each part of a Vonk "trades with the Medium where it stands, at its Vonk: a Winst takes its Energie, T, from it", and "What one holder hands another at the same Vonk, as an excess becomes its newborns’ Trouw, only moves between them and is no Winst, so the Medium books only the Vonk’s parts". The Medium's Energie is its Warmte, and "A Winst happens only where the Warmte there can pay it" (§VI.2).

**The mechanism.** Many respiring and photosynthetic cells make a large share of ATP through an electrochemical ion gradient. Electron transport or light-driven reactions pump ions, and ATP synthase couples the controlled return of those ions to phosphorylation (Mitchell 1961). Other return paths exist: basal leak, uncoupling proteins and carriers can dissipate the gradient or use it for transport (Ardalan, Smith & Jelokhani-Niaraki 2022). In mammalian F-ATP synthase, an eight-c-site rotor makes three ATP per full turn, so the ideal enzyme stoichiometry is about 2.7 protons per ATP, before the wider transport and leak costs of the cell. The rotor rotates of order 100 times per second in that mammalian system (Watt et al. 2010). Other c-ring stoichiometries occur in other organisms.

**The mapping.** ATP synthase is a Vonk at which one holder lets go and another joins: the protons give up what the membrane held, ATP takes it up, and the Medium books only the difference, the heat the machine sheds. The cell does not run on the energy around it. It runs on a difference it maintains across its own membrane, and it maintains that difference by drawing on a larger one outside. The Speelgoed's Medium holds no such difference: its Warmte is one quantity, and a Winst takes it where it stands. How that meets a cell that must be fed by a difference is taken up in *Thermodynamic Octaaf* §4.5. **Grade: Correspondence**, for the coupling at one Vonk.

**Food is a pair.** §V.1 says that **Voedsel (🍎)** gives up its Energie "only at its crossing with that Octaaf’s Godin, which takes what it gives, a Duo that crosses inside the eater", and "For most eaters, the Duo is the food’s electrons and the oxygen that takes them." A bond-energy analysis finds about 418 kJ released per mole of O₂ for complete combustion of more than five hundred organic compounds, with a few-per-cent spread (Schmidt-Rohr 2015). That phrasing attributes the large heat to the full replacement of O–O and fuel bonds by stronger product bonds, not to oxygen alone. The food is a maintained donor–acceptor pair: reduced carbon on one side, an oxidant on the other. Oxygenic photosynthesis often holds that pair open with sunlight (*Thermodynamic Octaaf* §3.11). Deep-sea chemolithotrophs use chemical donor–acceptor differences supplied by geology and seawater; some acceptors are not oxygen (Jannasch & Mottl 1985). **Grade: Correspondence**, and §4.2 is resolved.

### 2.5 Copies are never exact, and the error is bounded on both sides

§II.2: an Echo's "imperfection is load-bearing: every variation in the Veld enters through it", and §X: "That imperfection is the Speelgoed's single sanctioned channel for variation." At this Octaaf the copying that matters most is the copying of a cell's DNA when it divides. Its imperfection is a main source of new heritable variation. Read **Vervorming** here as the error of copying. The science bounds it from below and from above.

**From below: accuracy is bought.** A polymerase choosing between a right and a wrong nucleotide can tell them apart only as well as the difference in their binding energies allows. Hopfield showed that a cell can do better by checking twice, through a step that spends energy, typically by splitting a phosphate bond. With one such step, an error fraction f can fall toward f². He also showed that many side reactions of copying, which look wasteful, are such checks (Hopfield 1974). In *E. coli* three stages act one after another, and each has been measured. Base selection by the polymerase discriminates against errors by a factor of 200,000 to 2,000,000. Proofreading by the polymerase adds a factor of 40 to 200. Mismatch repair after copying adds a factor of 20 to 400 (Schaaper 1993).

**And it is not driven to zero.** Across the DNA-based microbes compiled by Drake, the genome-wide mutation rate clustered near 0.0033 per replication—about one mutation per 300 genome copies—despite a roughly 6,500-fold range in genome size (Drake 1991). That is an empirical scaling, not a universal constant for every organism or site. The possible balance includes the harm of mutations, the energetic/kinetic cost of repair, and selection becoming too weak to improve repair when population size is finite, the *drift-barrier* account (Sung et al. 2012).

**From above: too much distortion erases what is copied.** Eigen showed that a self-copying sequence of length L, copied with fidelity q per letter, can hold its information against mutation only if

```
q^L · σ > 1          roughly:  L < ln σ / (1 − q)
```

where σ is how much faster the intact sequence replicates than the background in the model fitness landscape (Eigen 1971). This simple threshold is a single-peak, quasispecies result, not a universal fidelity cut-off for all finite populations and epistatic landscapes. The broad principle has been tested with functional RNA: using two polymerase ribozymes of different fidelity, a small hammerhead sequence fell beyond or stayed within an operational error threshold, and repeated copying plus selection could preserve and improve variants (Papastavrou, Horning & Joyce 2024).

Vervorming at this Octaaf is bounded on both sides: below by what accuracy costs, above by what accuracy must preserve. Between those bounds lies the channel for variation that §X describes, and every heritable change travels through it. (The threshold is named after Manfred Eigen. The overlap with the Speelgoed's word is a coincidence.) **Grade: Constraint.**

---

## 3. The Primitives at This Octaaf

### 3.1 Trouw: the conductance between two cells

Neighbouring cells in most solid tissues are joined by gap junctions. Each is a cluster of channels, and each channel is built from two halves, one contributed by each cell, docked across the narrow gap between them. Ions and small molecules pass directly from one cell's interior to the other's (Goodenough & Paul 2009). For the electrical potentials V₁ and V₂ of two coupled cells:

```
C₁ · dV₁/dt = G · (V₂ − V₁) + (the cell's other currents)
C₂ · dV₂/dt = G · (V₁ − V₂) + (the cell's other currents)
```

G is the junction's conductance, and C₁ and C₂ are the cells' capacitances. The Speelgoed moves an Eigen by the poles its Partners stand at, Σ y_ij·ñᵢⱼ (*Formal Structure* §II), while a junction passes current in proportion to the difference of two continuous potentials, so the two share no equation. What they share is one weight between two members. **Grade: Correspondence.**

The shared weight is G, one value for the pair, as §II.2 requires: Trouw is "one value, shared by both sides". Each cell moves at the rate G/C, the shared weight divided by its own capacitance, as each Relatie moves on its own timescale (*Formal Structure* §II). As at the thermodynamic Octaaf, asymmetry enters through the members, not through the weight (*Thermodynamic Octaaf* §3.1). And the shared weight can only be measured on the pair: G is found by recording from both cells at once and measuring the current that passes from one to the other.

**A weight that depends on which side leads.** Some electrical junctions conduct far better in one direction than the other. The first electrical synapse ever found, between nerve cells in the crayfish, passed signals from one cell to the next but hardly back (Furshpan & Potter 1959). At any moment the current is still a single current, felt equally by both cells, so the weight is still shared. But its value depends on which member's potential is higher, and it changes the instant that order changes. The Speelgoed's Trouw changes only at its own Relatie's Vonken (*Formal Structure* §II). A Trouw that switches with the sign of the gap is behaviour the Speelgoed does not describe, and it is recorded at this Octaaf (§4.1).

### 3.2 The Zelf: a bacterium that compares itself with itself

*E. coli* swims in straight runs, and every so often it tumbles to pick a new direction at random. It climbs toward food by tumbling less often when conditions are improving. To know whether they are improving, it has to compare its present reading with its own recent one, and it keeps that comparison on its own receptors.

**The mechanism.** The receptors control a kinase, CheA. Active CheA passes a phosphate to a messenger protein, CheY, which makes the flagellar motors reverse, and the cell tumbles. Food molecules binding to the receptors lower CheA's activity, so the cell tumbles less. Two enzymes then adjust the receptors themselves. CheR adds methyl groups, which raise the receptors' activity. CheB, switched on by CheA, removes them. Methylation therefore rises slowly whenever activity is below its usual level and falls whenever it is above, until activity returns to where it was. The methylation level is the cell's slow record of its own activity, and the cell's behaviour follows the gap between its present activity and that record (Barkai & Leibler 1997; Alon et al. 1999).

In Speelgoed terms this is a **Zelf**, a "Relatie with itself", whose two sides are "its own Eigen, tracked by an Echo that is its self-perception, and the Zelf read as one" (§VII.1). The receptors' activity is the Eigen. The methylation level is the self-Echo. The gap between them, the self-gap, drives what the cell does.

**Holding the Eigen steady, closely.** Under tested step changes and a range of protein levels, receptor-complex activity returns nearly to its pre-stimulus value, although the return time changes (Alon et al. 1999). The robust-adaptation result depends on the methylation loop accumulating the deviation from its set point, the strategy engineers call integral feedback (Yi et al. 2000). Large perturbations or broken assumptions can spoil exactness; the observed quantity is the network output, not a perfectly controlled microscopic variable. §VII.1: "With a strong Zelf, a Relatie holds its Eigen steady". **Grade: Correspondence (measured, model-bounded).**

**Zero transport, nonzero distortion.** §VII.1 gives the Zelf δ = 0 but not υ = 0: "A Zelf’s Echo is never a clean mirror". Korobkova and colleagues watched unstimulated single bacteria and found behavioural variability exceeding the simple Poisson expectation. Part of the variability arose within the signalling network, and changing a network component altered it (Korobkova et al. 2004). That demonstrates a self-Echo that is noisy; whether a particular noise level is selected because it is useful remains a functional question, not a conclusion from variability alone. **Grade: Correspondence (measured).**

### 3.3 Quorum sensing: a group that reads itself

**The mechanism.** Many bacteria release an autoinducer. In a sufficiently enclosed, mixed system its concentration can rise with population density, production rate and confinement. A receptor reads that concentration, and a threshold can switch a gene set; feedback sometimes increases production again (Waters & Bassler 2005). In open or flowing environments, advection, degradation and spatial clustering make signal concentration a proxy for density plus transport and geometry—not population count alone. The first case found was in luminous marine bacteria, which make light once their medium has been sufficiently "conditioned" (Nealson, Platt & Hastings 1970). Such responses can coordinate outputs that are ineffective for an isolated cell, including light, secreted products and biofilms.

**The mapping.** The Lexicon defines **Aandacht** as "A shared, temporary Drempel formed when multiple Relaties aim their Zin at a single Eigen". A quorum circuit lets many cells read one local signal field and, in the idealised case, cross a shared threshold over a similar interval. Real populations respond heterogeneously because their densities, receptor levels and transport conditions differ. The Eigen read is not simply the population's head count; it is the history and geometry of the accumulated signal field. *Formal Structure* §VIII writes Aandacht as aims that amplify a focal Relatie, and here the group can be read as that focal whole. Whether this is Aandacht or the Zelf of a group is left open (§5, item 6). **Grade: Correspondence (idealised group threshold).**

### 3.4 Start and the Vol pole: division after a fixed addition

§IV.3: "A Winst can carry a Relatie past its Vol. What it holds past that pole can reach a Drempel of its own, and so become a new Solo, bound at once to what bore it and born into every Relatie that one belongs to". *Formal Structure* §XI makes it a two-step comparison: an excess past the Vol pole, T_excess = ε_K − W_K, held only "until the excess exceeds a Drempel of its own, θ_new: there it becomes a new Solo". Then, "What it holds falls back by what it hands and stands within its Vol pole again".

**The mechanism.** For decades the textbook answer was a fixed critical size. Single-cell measurements of several rod-shaped bacteria, across numerous growth conditions, found an adder-like behaviour: on average, cells added a near-constant size between birth and division regardless of birth size (Campos et al. 2014; Taheri-Araghi et al. 2015). Budding yeast also showed an incremental strategy over successive buds in the tested conditions (Soifer, Robert & Amir 2016). The adder is a robust phenomenology, not a universal molecular mechanism. Slow growth, nutrient perturbations, shape changes and chromosome-replication control can make cells move toward sizer-, timer- or double-adder-like regimes. One bacterial mechanism links division to accumulation of division proteins such as FtsZ; perturbing FtsZ changes division size and homeostasis (Si et al. 2019), while another analysis ties division to initiation of DNA replication (Witz, van Nimwegen & Julou 2019).

**The mapping.** In an adder regime, the increment can be read as excess and an accumulated division factor as θ_new. The rule corrects size over generations without requiring a direct measurement of absolute length: a fixed addition is enough, on average (Campos et al. 2014). That is a correspondence to the stated phenotype, not proof that all cells set their Vol pole in the same way. **Grade: Correspondence (phenomenological).**

**Which of the two is the parent?** In *Formal Structure* §XI the Relatie that bore the excess persists, and its newborns bind to it at once. Budding yeast fits that picture: the mother persists, the bud is the new Solo, bound to her from the start, and the mother adds a constant amount between successive buds. A dividing bacterium seems to leave two equal cells and no parent. They are not equal. One of the two keeps the older end of the rod. In *E. coli* that cell grows more slowly, bears fewer offspring and dies more often, and its discoverers read it as "an aging parent repeatedly producing rejuvenated offspring" (Stewart et al. 2005). In rich and steady surroundings it can go on for hundreds of generations without slowing further (Wang et al. 2010), and the line that keeps the old end and the line that keeps starting clean each settle at a pace of their own (Proenca et al. 2018). So here too one stays, and what it keeps is the wear. A yeast mother does the same: the damaged proteins stay with her when the bud leaves (Aguilaniu et al. 2003; §5, item 3).

### 3.5 A bond that became a body, seen from inside

The Ecological Octaaf described endosymbiosis from outside: mitochondria in animal and plant cells descend from bacteria that came to live inside another cell (*Ecological Octaaf* §3.5). From inside the cell, the depth of that merger can be counted.

The human mitochondrion still carries a genome of its own, 16,569 base pairs long, with genes for 2 ribosomal RNAs, 22 transfer RNAs and 13 proteins (Anderson et al. 1981). MitoCarta3.0 lists 1,136 human genes whose proteins have strong evidence of mitochondrial localisation; the 13 protein-coding genes in the mitochondrial genome are the small remainder, while the rest are nuclear-encoded and imported (Rath et al. 2021). Over the history of the bond, most of the former partner's genes moved into its host. The organelle had long been considered ubiquitous among eukaryotes, at least in reduced form, but that was not an exceptionless law (Karnkowska et al. 2016). The bond has become a body: "A bound Relatie, taken as one, is a Solo of its own" (§VIII.1), and the mitochondrion is one of §VIII.3's Leden that, where the work is divided far enough, "come to live only within it, and they end with it". The Speelgoed's own Check cites this organelle.

**And once it was undone.** In 2016 the genome of a single-celled eukaryote, *Monocercomonoides*, turned out to lack all the hallmark proteins of a mitochondrion. Its ancestors had one and lost it. The one job that had seemed to make the organelle indispensable, assembling iron–sulfur clusters, had been taken over by a different system acquired from bacteria (Karnkowska et al. 2016). Even this bond, one of the deepest in biology, was undone once, and the work that had held it in place had passed to another bond. §VI.4: "Greep does not remove the Einde. It postpones it."

**And it has been caught under way.** A single-celled marine alga carries a cyanobacterium that fixes nitrogen for it. The guest divides in step with its host and takes in proteins made from its host's genes, so its finders count it as an organelle in an early stage, the nitroplast (Coale et al. 2024). The first step has even been made by hand. Bacteria of two kinds were injected into the cells of a fungus. One kind was walled off. The other was handed on to a few of the fungus's offspring, and once only the lines that kept it were let through, the bond came to cost the fungus several orders of magnitude less, while mutations gathered in the host (Giger et al. 2024). Two poles, and the same door: kept out, or taken in. **Grade: Correspondence (measured).**

### 3.6 Masker: the virus that writes "self" on its messages

**The mechanism.** A cell has to tell its own RNA from a virus's, and one way it does so is by a mark. The messenger RNAs of animals and other complex cells carry a cap at their front end, methylated at two positions. The second methylation, at the 2'-O position, had remained of uncertain function for 35 years after its discovery. Daffis and colleagues found it. Proteins of the IFIT family, made in response to interferon, act against RNA that lacks this mark. A West Nile virus mutant unable to add the mark was crippled in normal cells and mice, but caused disease in mice lacking interferon signalling. Pox- and coronavirus mutants lacking it were similarly exposed. Many viruses carry their own enzymes for adding the mark. The authors concluded that the mark lets the cell distinguish self from non-self RNA, and that the viruses use it to escape that distinction (Daffis et al. 2010).

**The mapping.** This is a **Masker**, a Relatie "put between its wearer and whoever reads it", "created and chosen to mimic certain Spectra and worn for a phase: on each it mimics, its Eigen is read for its wearer’s own" (Lexicon). The cell's sensors are its Echo of its partner, and "Its readers’ Echoes track it faithfully". Take the mask away, and the virus is caught. The Lexicon says the Parasiet that wears a Masker "Collapses into Schok upon exposure". **Grade: Correspondence (measured).**

The virus is the plainest Parasiet at this Octaaf, and it is more than that (§3.10). The next section takes up the hard one.

### 3.7 Parasiet: cancer, a member that defects

**The cooperation it breaks.** A body of many cells runs on cooperation between them. Its cells restrain their own division, die when told to, specialise, share resources, and maintain their shared surroundings. Cancer has been described as cheating on exactly these five foundations of multicellular life (Aktipis et al. 2015). Its known capabilities read as a list of withdrawn bonds: sustaining its own growth signals, evading growth suppressors, resisting cell death, dividing without limit, inducing blood vessels to feed it, invading other tissues, reprogramming its energy use, and evading destruction by the immune system (Hanahan & Weinberg 2011).

**The mapping.** The Speelgoed's **Parasiet** is a Relatie that "lives on a host through a Masker that has hardened", "while its Waarneming reads the host as a resource" (Lexicon). A cancer population can exploit body resources and withdraw from multicellular controls; it is not one uniform cell, and the tumour is not a single intentional Parasiet. Many proliferating cancer cells rewire nutrient use toward biomass and signalling, but others retain substantial oxidative phosphorylation and switch between glycolysis and respiration according to genotype and microenvironment (Vander Heiden, Cantley & Thompson 2009). Cancers can also survive policing behind signals that the body uses physiologically:

- **PD-L1.** T cells carry a receptor, PD-1, that switches them off when it meets its partner molecule, PD-L1. The system normally helps the immune system tolerate the body's own tissues. Tumour cells that display PD-L1 were less easily killed by T cells and grew more aggressively in mice, and an antibody blocking PD-L1 reversed both effects (Iwai et al. 2002).
- **CD47.** Healthy cells display CD47, a "don't eat me" signal read by the macrophages that clear damaged cells. Blood stem cells raise it for a while when inflammation sets them migrating, and leukaemia cells co-opt the same ability to avoid being eaten (Jaiswal et al. 2009). Antibodies that block CD47 let macrophages engulf leukaemia stem cells (Majeti et al. 2009).

The same physiological signal can be Bloot in healthy tolerance and part of a hardened Masker in a tumour context. The mapping is about the host reading the signal, not a cancer cell consciously presenting an identity.

**Exposure, measured honestly.** The Lexicon says the Parasiet "Collapses into Schok upon exposure". At this Octaaf that holds only for tumours whose defence includes the blocked pathway and whose environment still contains an effective immune response. In an early anti-PD-1 trial, objective responses occurred in 18% of lung cancers, 28% of melanomas and 27% of renal cancers; responses were enriched among PD-L1-positive tumours in that small biomarker analysis (Topalian et al. 2012). In a later phase 3 squamous-lung-cancer trial, PD-L1 expression "was neither prognostic nor predictive of benefit" (Brahmer et al. 2015). Tumours vary in immune infiltrate, neoantigen load, antigen presentation and escape routes, and immune pressure selects escape variants through immunoediting (Dunn et al. 2002). **Grade: Correspondence (measured, partial and pathway-specific).**

**And some can be led back.** In acute promyelocytic leukaemia, white blood cells stop halfway to maturity and multiply. A form of vitamin A sets them going again. Of the first 24 patients given it, every one went into remission, one after a second drug was added, and in the dish the leukaemia cells of nearly all who were tested matured into ordinary granulocytes (Huang et al. 1988). In a later trial, with arsenic trioxide beside it in place of chemotherapy, all 77 patients who could be evaluated went into complete remission, and after two years 97% had had no relapse or other setback (Lo-Coco et al. 2013). Here the defector is not hunted down. It is brought to finish what it had begun, and then it ends as its kind does. It is one leukaemia among many. But it shows that withdrawing from the body is a pole like any other, and that the way back can stand open. **Grade: Correspondence (measured).**

### 3.8 Einde and Doem: an ending kept inside, and an ending that spreads

**Two ways to end.** In **apoptosis** a cell takes itself apart, condenses and forms membrane-bounded bodies that phagocytes can clear (Kerr, Wyllie & Currie 1972). Timely clearance is usually weakly inflammatory, but apoptotic cells emit find-me/eat-me signals, can undergo secondary necrosis if not cleared, and can release danger-associated material (Sachet, Liang & Oehler 2017). In primary **necrosis**, membrane integrity fails and intracellular material can trigger inflammation, which aids defence and repair but can also damage tissue (Rock & Kono 2008).

The Speelgoed has room for both, but the boundary is not absolute. An **Einde** ends a Relatie, and what it stored "is released at once" (§IV.3). A **Doem** is "A cascade of crossings towards Van through the Leden a Relatie is made of and the Relaties it belongs to" (Lexicon). Apoptosis can confine most of the demolition within the cell and package it for removal; clearance and secondary necrosis still send signals outward. Necrosis and regulated necrosis release more of the contents immediately. **Grade: Correspondence**, with inward/outward as a tendency rather than a clean binary.

**The line is not clean.** Some necrotic deaths are programmed. In necroptosis, RIPK3 and MLKL carry out a regulated, inflammatory membrane rupture, triggered by several immune pathways (Pasparakis & Vandenabeele 2015). In Speelgoed terms, it is a cell programme whose outward consequences are part of its function; the "purpose" is selected at the organismal level, not read into one molecule (§5, item 8).

**Programmed.** In the embryo of the hermaphrodite worm *C. elegans*, 671 cells are made and 113 of them die. Because the embryo's lineage is invariant, the same cells die in every embryo (Sulston et al. 1983). Their deaths are carried out by the worm's own genes. In worms lacking the genes *ced-3* or *ced-4*, the cells that should die survive and take on other fates, and the worms appear grossly normal (Ellis & Horvitz 1986).

**Decided at a Drempel.** Release of cytochrome c can activate the caspase pathway that dismantles the cell. In the single-cell assay of Goldstein and colleagues, the release was rapid and complete once initiated—over about five minutes—and the duration was approximately invariant across the tested stimuli, delays and temperatures from 24 °C to 37 °C (Goldstein et al. 2000). The waiting time varied; the release event did not. That supports an all-or-none crossing in this measured system, not one clock speed for every apoptotic pathway.

**Even this crossing can have two poles.** Tang and colleagues removed apoptotic stimuli from cells that had already shown mitochondrial fragmentation, caspase-3 activity and DNA damage; many recovered, a process later called *anastasis*. Recovered populations also carried chromosomal changes and transformed more often in those experiments (Tang et al. 2012). Reviews now describe recovery in cell culture and some animal settings, while tracing late recovery in vivo remains difficult (Tang & Tang 2018). This is not evidence that every dying cell can return, and it does not erase a point of no return after terminal membrane loss. It is evidence that the threshold can be delayed or crossed back within an indicated range. §II.2 gives a Drempel two poles, but the biology sets the window.

### 3.9 Rouw and Diepte: CRISPR, a record of ended infections

**The mechanism.** Many bacteria and archaea keep a record of the viruses they have survived. In a region of their genome called CRISPR, short pieces of viral DNA, called spacers, sit between repeated sequences. The record works in three steps:

1. **Adaptation.** When a cell survives an infection, it can cut a piece of about thirty letters out of the invader's DNA and insert it into the array as a new spacer.
2. **Expression.** The array is read into short RNAs, each carrying one spacer.
3. **Interference.** Bound to Cas proteins, each RNA searches the cell for DNA that matches its spacer, and the match is cut.

Barrangou and colleagues showed the principle directly. After a viral attack, bacteria integrated new spacers derived from the virus, and adding or removing particular spacers changed which viruses the cell resisted (Barrangou et al. 2007). Adding one new spacer is the most common outcome of surviving an attack, and spacers added one after another increase resistance step by step (Deveau et al. 2008).

**The record does not normally turn on its keeper.** A target is recognised not only by a spacer match but also by flanking-sequence or repeat-context rules, depending on CRISPR type (Mojica et al. 2009; Marraffini & Sontheimer 2010). These self-versus-non-self checks are important, but they are not one universal mechanism across every CRISPR system.

**The mapping.** §IX.10: "An Echo always outlives its Relatie", and an ended Relatie's Trouw stays, "feeding Diepte for as long as its keeper lives" (*Formal Structure* §XII). A spacer is a trace of viral DNA kept after a threat, analogous to **Rouw**. The array is **Diepte**, a stored set that can colour later recognition. The mapping is measured, but CRISPR records are mutable inherited sequences rather than immutable Echoes in the strongest sense. **Grade: Correspondence (measured)**; a record that can be lost is Open (§4.4).

Two features go beyond the Speelgoed as written:

- **The record is inherited.** The array lies in the chromosome, so a daughter cell carries the records of infections it never met (§5, item 4).
- **The record can be lost from the cell.** CRISPR arrays change both by adding spacers and by deleting or recombining them (Horvath et al. 2008). §IX.10 says "Rouw is permanent". At this Octaaf, a local biological archive can lose a spacer; any claim about microscopic information moving into the Medium is a different, finer statement (§4.4).

### 3.10 The Triniteit: the cell, the virus, and the step before them

*Weefsel* §XII names them. The cell is the God, which "lives on its own with ribosomes of its own". Its Godin is the virus: "its genes in a coat, all pull, read only where a cell’s ribosomes read them". The Spectrum between them "runs from reading itself to being read by another".

**The poles can be weighed.** The smallest genome that has kept a cell growing and dividing on its own in a dish was designed for the purpose. It holds 473 genes, and about two fifths of them serve the reading of the genome itself (Hutchison et al. 2016). At the other pole, the RNA of the phage MS2 is 3,569 letters long, enough for a coat and an enzyme that copies it, and it has nothing to read itself with (Fiers et al. 1976).

**The walk between them is peopled.** Tupanviruses carry up to 70 transfer RNAs and nearly everything else that reading takes: "only the ribosome is lacking" (Abrahão et al. 2018). From the other side comes an archaeon found in the company of a single-celled alga. It has given up almost every way of feeding itself, and kept little beyond what copies and reads its own genes (Harada et al. 2026). One thing parts the two sides: a ribosome of one's own. **Grade: Correspondence (measured).**

**A second Godin was taken in.** *Weefsel* §XII also reads the cell with the bacterium that came to live inside it, "Leeg in this Relatie whatever it was in its own", and both readings hold. §3.5 follows that one.

**The step before.** How the strands of the Molecule Octaaf came to meet in a cell is not known. What the science can report is how hard that step has been to understand.

**RNA at the centre.** Every living cell makes its proteins on ribosomes, and the ribosome's catalytic core is RNA. In the archaeal ribosome that Nissen and colleagues solved, no protein side chain comes within about 18 ångströms of the bond being formed (Nissen et al. 2000). *Weefsel* §XI makes RNA the God of an Octaaf of its own, the one that works, with DNA as the one that keeps and the cell as their union. RNA can both carry information and catalyse reactions, which led to the hypothesis that life began in an *RNA world*, before DNA and proteins took over those two roles (Gilbert 1986).

**The hard parts.** The hypothesis faces three well-known problems, and each touches a Speelgoed primitive.

1. **Ribose falls apart.** At pH 7, ribose has a half-life of 73 minutes at 100 °C and 44 years at 0 °C, and other sugars behave similarly (Larralde, Robertson & Miller 1995). Taken as an Arrhenius law, those two numbers imply an activation energy of about 107 kJ/mol, computed for this entry: the Wijk in its thermodynamic form (*Thermodynamic Octaaf* §2.2). Larralde and colleagues concluded that the first genetic material could not have contained ribose. Binding changes the picture. Borate minerals stabilise ribose (Ricardo et al. 2004). And a reaction sequence has been found that builds two of RNA's four letters, the pyrimidine nucleotides, from plausible early-Earth ingredients without passing through free ribose at all (Powner, Gerland & Sutherland 2009). "Greep does not remove the Einde. It postpones it" (§VI.4).
2. **Copying needs fidelity.** An RNA that is to evolve must be copied accurately enough to stay below the error threshold (§2.5).
3. **Copying itself.** The decisive test is an RNA that can support a copying cycle. In 2026 a 45-nucleotide polymerase ribozyme, QT45, was found to synthesise both its complementary strand and a copy of itself in mildly alkaline eutectic ice using triplet substrates (Gianni et al. 2026). These were separate reactions. Complement synthesis from a random 64-triplet pool reached 94.1% per-nucleotide fidelity and 0.24% full-length yield in 72 days; the resulting full-length complements were only 10.9% perfect. Self-copying used a defined set of triplet substrates plus one hexamer, yielded 0.17% full-length product in 72 days, and 43.4% of sequenced full-length products had the intended sequence. It is therefore a demonstration of the two necessary synthetic reactions, not yet a closed, autonomous self-replication cycle. A conditional `qᴸ` calculation cannot apply the 94.1% random-complement fidelity to the defined-substrate self-copy and call that one measured system. The paper's own quasispecies analysis estimates a very small active population at its 92.6–94.1% random-pool fidelities; higher fidelity is still needed for the intended genotype to dominate a fitness landscape. Related ribozyme systems have achieved open-ended exponential RNA replication under pH/freezing cycles, including a fragment of a polymerase ribozyme (Attwater et al. 2025).

**Grade: Open**, for this step. The science cannot yet show how one scale seeded the next. The Speelgoed says that "the line of God/Godin Duos continues, each union giving the next Octaaf its God". Here, the seeding is still being found out.

### 3.11 Tijd: the clocks of a tissue

Many eukaryotic cells carry circadian oscillator networks that return approximately to the same state each day; bacterial clocks and photoperiodic systems follow other architectures. Here Tijd is read in the mammalian-cell systems described below.

**Each cell has its own.** Imaged one by one, single fibroblasts "oscillate robustly and independently with undiminished amplitude and diverse circadian periods" (Welsh et al. 2004). Their clocks keep running through cell division (Nagoshi et al. 2004).

**The tissue's pace is inherited while the Relatie holds.** §IV.1: "A Relatie passes the pace of its Tijd on to its Leden, by the Greep it gives each." So "Partners draw towards one pace while their Relatie holds, each keeping its own in the measure it holds itself." In the suprachiasmatic nucleus (SCN), the brain's master clock, the cells are coupled. After a drug had set every cell clock to the same phase and was withdrawn, "intrinsic interactions among cell clocks reestablished the stable program of gene expression across the assemblage"; action potentials helped to establish that synchrony (Yamaguchi et al. 2003). Fibroblasts in a dish have no such coupling. Started together, their phases became randomly distributed after several days, and the rhythm of the population faded although each cell kept its own (Welsh et al. 2004). **Grade: Correspondence.**

**Binding lends precision.** A Lid "runs on the Tijd of every Relatie it stands across in that gives it Greep, its Zelf among them" (*Formal Structure* §II), and here the whole keeps better time than its parts. The cycle-to-cycle variability of the period was under 40 minutes in mice and in intact SCN tissue, against 2.1 hours in dispersed SCN neurons. The most precise single neuron was "10 times noisier" than the most precise tissue or mouse (Herzog et al. 2004). **Grade: Correspondence.**

**Left alone.** A cell cut off from its tissue falls back to a pace of its own, faster or slower than the tissue's. It loses the shared pace, and the whole loses its precision (§4.5).

---

## 4. Where the Speelgoed Meets Resistance

**4.1 Trouw that depends on which side leads (§II.2, *Formal Structure* §II).** *Kept at this Octaaf.* A rectifying junction carries one current, felt equally by both cells, so its Trouw is still "one value for both" (*Formal Structure* §II; §3.1). But that value depends on the sign of the gap and changes the instant the sign changes, while the Speelgoed's Trouw changes only at its own Relatie's Vonken. This behaviour is recorded here, at the Octaaf where it was found, and is not proposed for the Speelgoed.

**4.2 Food is a pair (§V.1; Lexicon).** *Resolved.* At this Octaaf the Energie of food lies in a pair, reduced carbon and oxygen, and not in either member alone (§2.4). §V.1 says the same: Voedsel gives up its Energie "only at its crossing with that Octaaf’s Godin, which takes what it gives, a Duo that crosses inside the eater".

**4.3 Passive sharpening trades lag for precision (*Formal Structure* §XIV).** *Constraint, in a passive counting model.* The Speelgoed leaves the Ontspanning τ and the noise share υ as separate open quantities. In the minimal receptor-counting model they are linked by integration time (§2.3). Active sensing and feedback can change the trade-off by spending additional resources, and a real bacterium stands well short of the bound, held back by noise of its own (§2.3). The Thermodynamic and Neuroscience Octaven find related, not identical, speed–precision boundaries (*Thermodynamic Octaaf* §2.1; *Neuroscience Octaaf* §2.1).

**4.4 A local record that can be lost (§IX.10).** *Open.* CRISPR spacers are added, recombined and deleted (§3.9). §IX.10 says "Rouw is permanent", while a cell's sequence archive is not. The Thermodynamic Octaaf restricts microscopic information permanence to a global fine-grained description and does not assign a heat cost to coarse-graining alone (*Thermodynamic Octaaf* §3.6). At this Octaaf the spacer may disappear from a cell and its descendants; whether that is a quiet Rouw, a transfer to another holder or simply a loss outside the archive model remains open.

**4.5 "Left alone, a Zelf loses the quickening of every bond it held across and runs on its own pace" (§IV.1).** *Constraint, kept at this Octaaf.* *Formal Structure* §II adds where it goes: where no Relatie gives it Greep, "it runs on its own, t⁰ᵢ". At this Octaaf a cell cut off from its tissue does fall back to a pace of its own, but that pace may be faster or slower than the tissue's (§3.11). What it loses for certain is the shared phase and the precision of the whole.

---

## 5. Open Problems

1. **Where does reading oneself begin?** Between the cell and the virus stand viruses that carry almost all it takes to read, and cells that have kept almost nothing else (§3.10). Is there a Drempel on that Spectrum, crossed once and for good, or can a line walk it both ways? And which way did the first viruses walk: down from a cell, or up beside it?
2. **The step itself.** How did the strands of the Molecule Octaaf become a cell? Is an RNA that copies itself (§3.10) that step, or only one part of it? *Weefsel* §XII asks whether copying, growth and division, "each shown apart, ran in one round in the protocell".
3. **What does the parent keep?** In yeast and in *E. coli* the one that stays keeps the damage, and the one that leaves starts clean (§3.4). Is wear what it costs to be the one that stays? And where division is the unravelling of §VIII.3, in which "every Lid comes out bound to a newborn", who keeps it then?
4. **Inherited Rouw.** A daughter cell carries the CRISPR records of infections it never met (§3.9). A newborn can take an ended Zelf's Zelf-Rouw as its own and feed its Diepte from it (*Formal Structure* §XIII). Is a daughter's array that, or something the Speelgoed has not yet named?
5. **Lost Rouw.** When a spacer is deleted, has that Rouw gone quiet, or has it left the cell for the Medium (§4.4)?
6. **A group that reads itself.** In quorum sensing, many cells read a shared signal field whose strength can encode local density, confinement and production history (§3.3). Is that Aandacht, or the Zelf of a group (§I; §VIII.5)?
7. **Trouw that depends on direction.** Does a Trouw whose value depends on which member leads appear at other Octaven (§4.1)?
8. **An ending whose outward effects are functional.** Necroptosis is carried out by a regulated cell programme and often raises an immune alarm (§3.8). Is that still a Doem when the outward cascade serves the larger Relatie, or a third kind of ending?
9. **Tijd.** A cell cut off from its tissue keeps its own pace and loses the shared one (§3.11). Is that what a lonely Zelf loses at every Octaaf: the pace it shared, rather than its speed?

---

## 6. Closing

The cellular Octaaf is where many of the Speelgoed's shapes can be watched one bond at a time. A gene switch remembers which way it was pushed, and two genes that push each other away follow the Speelgoed's own equation where their push is steep. A cell holds its state against the noise of its own small numbers, longer the deeper it is held, and never for ever. It reads its surroundings one molecule at a time, and its own noise drowns out more than theirs. It copies itself almost exactly, and what is not exact is where everything new comes in.

The bonds are as plain. A bacterium holds itself steady by comparing itself with itself. A virus passes by wearing the cell's own mark. A cancer turns the body's own signals into cover, and one leukaemia can be led back. A bacterium keeps pieces of the viruses it survived, hands them on, and can lose them again. And a guest that came to stay has become the part that burns for its host.

Two findings stay at this Octaaf: a junction whose weight depends on which side leads, and a record of an ended bond that can be deleted. At its foot the hardest step is still being found. One small RNA can write its mirror strand and can write itself, each apart. Nobody has yet seen the round close.

That is the *how*. The *why* is for the Speelgoed to say.

---

## Revision Note

On 17 October 2026 this entry was aligned with the rebuilt Speelgoed. Section numbers here are unchanged.

- Every quotation and section reference now points to the current text (the Van Motor is now Stilte's Trek and its Wijk, Creatie is Start, the Koppel is the Relatie, §VIII.3 is §VIII.5, §VIII.5 is §VIII.10, §VIII.7 is §VIII.13, §XVI is §XV).
- The Speelgoed no longer writes its Drempel as a pitchfork. The toggle switch of §2.1 now meets the Speelgoed's Eigen motion in the limit of steep repression, an Identity that replaces the former one near the fork.
- The Speelgoed's Eigen no longer moves by y·(h − e), so the gap junction of §3.1 is graded Correspondence instead of Identity.
- Inhoud is now the Relatie's Gewenning, so the adder of §3.4 is read as an excess that starts from nothing at every birth.
- The Speelgoed no longer pairs a chosen Perfectus with a delivered Doem, so §3.8 reads apoptosis and necrosis as a Doem kept inside the cell and one that spreads.
- The Speelgoed's Molecule rung is now Water and hydrogen cyanide, forming formamide, and §III now places the Energie of food in a Duo, so §4.2 is resolved.
- §II no longer says that Greep steadies Tijd; §3.11 now grounds the tissue's precision in the inherited Tijd of §VIII.1.

On 20 October 2026 this entry was aligned with the Speelgoed of that date, which now comes in four Schriften:

- Section references follow the new numbering, quotations its wording, and the equations its symbols.
- The Medium's Spanning is retired. §2.4 now reads chemiosmosis as Energie moving between holders at one Vonk, booked by the Medium only as their difference, and refers the need for a gradient to *Thermodynamic Octaaf* §4.5.
- Inhoud is retired. Start now measures its excess past the Vol pole, and a Relatie that has borne falls back just within it, so the adder of §3.4 is counted between successive births, as budding yeast shows it.
- Diepte now holds every Rouw, and its old rule of falling with speaking is gone (§3.9).
- The Trinary Root is now the Triniteit (§3.10).

On 21 October 2026 the Speelgoed's §VI gained a first section, What a binding holds, so references to its Warmte, Bloei and Doem, Stilte’s Trek and Holding now read §VI.2 to §VI.5.

Later on 21 October 2026 the Speelgoed's Schrift IV gained a chapter, De Vlinderweg, so the Parasiet now reads §L; and §XV now has a Lid's Tijd inherited by Greep, its own Zelf among what holds it, so §3.11 quotes that wording.

Later that day the Speelgoed's §V.1 came to say that Voedsel gives up its Energie only at its crossing with its Octaaf's Godin, a Duo that crosses inside the eater, so §2.4 and §4.2 quote that wording.

On 22 October 2026 the Speelgoed's §XIX came to name what one holder hands another at a Vonk, as an excess becomes its newborns' Trouw, so §2.4 quotes that wording.

On 26 October 2026 the Speelgoed reworded its Gericht (§X), the supply of §XIX, and the Lexicon's Masker and Parasiet, so §2.3, §2.4, §3.6 and §3.7 quote that wording.

On 2 November 2026 the Speelgoed's chapter numbers came to restart in every Schrift, so references to its later Schriften now name them: the former §XIV to §XXVII are *Formal Structure* §I to §XIV, the Octaaf chapters of the Weefsel read *Weefsel*, and De Berg to War read *Mensen en Parasieten*. Its §2.4, §3.4, §3.6, §3.8 and §3.9 quote the new wording of the supply, Start, the Masker, the Doem and Diepte.

On 8 November 2026 the Lichaam, gone from the Speelgoed, is gone from this entry too: the Preface names what this Octaaf reads as one, and §1 and §3.5 read the cell as a bound Relatie taken as one, a Solo of its own (§VIII.1).

On 30 November 2026 the God/Godin quotations were aligned with the rebuilt *Weefsel*: a union gives the next Octaaf its God, and its Godin is a Lid of that God beside its own God. The cell's scientific argument and Open grade are unchanged.

On 1 December 2026 the cell-level derivations were audited without adding Speelgoed mechanics. The adder, receptor bound, large-deviation switching, chemiosmotic stoichiometry and circadian synchrony are now tied to specified organisms and regimes. Proton leak, quorum transport, apoptosis clearance, CRISPR record loss and cancer metabolic/immune heterogeneity are stated where they affect the mapping. The QT45 result is separated into two demonstrated reactions with their actual fidelities and yields rather than presented as a closed self-replication cycle.

On 26 December 2026 this entry was reviewed. The *Weefsel* now names the cell's God and Godin, so §3.10 reads the cell and the virus at the two poles, with what stands between them, and keeps only the step from RNA to the cell Open; §5, items 1 to 3 follow it. New findings were added: a bacterium's own noise outweighs that of the arriving molecules (§2.3), a dividing bacterium has a parent after all (§3.4), an organelle in the making and a bond begun by hand (§3.5), and a leukaemia that can be led back (§3.7). Remarks on earlier versions moved out of the text, since this note already lists them, and the Closing was rewritten in plainer words. Thirteen references were added.

---

## References

Abrahão, J., et al. (2018). Tailed giant Tupanvirus possesses the most complete translational apparatus of the known virosphere. *Nature Communications*, 9, 749. [doi:10.1038/s41467-018-03168-1](https://doi.org/10.1038/s41467-018-03168-1)

Acar, M., Becskei, A., & van Oudenaarden, A. (2005). Enhancement of cellular memory by reducing stochastic transitions. *Nature*, 435(7039), 228-232. [doi:10.1038/nature03524](https://doi.org/10.1038/nature03524)

Aguilaniu, H., Gustafsson, L., Rigoulet, M., & Nyström, T. (2003). Asymmetric inheritance of oxidatively damaged proteins during cytokinesis. *Science*, 299(5613), 1751-1753. [doi:10.1126/science.1080418](https://doi.org/10.1126/science.1080418)

Aktipis, C. A., Boddy, A. M., Jansen, G., Hibner, U., Hochberg, M. E., Maley, C. C., & Wilkinson, G. S. (2015). Cancer across the tree of life: Cooperation and cheating in multicellularity. *Philosophical Transactions of the Royal Society B*, 370(1673), 20140219. [doi:10.1098/rstb.2014.0219](https://doi.org/10.1098/rstb.2014.0219)

Alon, U., Surette, M. G., Barkai, N., & Leibler, S. (1999). Robustness in bacterial chemotaxis. *Nature*, 397(6715), 168-171. [doi:10.1038/16483](https://doi.org/10.1038/16483)

Anderson, S., et al. (1981). Sequence and organization of the human mitochondrial genome. *Nature*, 290(5806), 457-465. [doi:10.1038/290457a0](https://doi.org/10.1038/290457a0)

Ardalan, A., Smith, M. D., & Jelokhani-Niaraki, M. (2022). Uncoupling proteins and regulated proton leak in mitochondria. *International Journal of Molecular Sciences*, 23(3), 1528. [doi:10.3390/ijms23031528](https://doi.org/10.3390/ijms23031528)

Assaf, M., & Meerson, B. (2017). WKB theory of large deviations in stochastic populations. *Journal of Physics A: Mathematical and Theoretical*, 50(26), 263001. [doi:10.1088/1751-8121/aa669a](https://doi.org/10.1088/1751-8121/aa669a)

Attwater, J., Augustin, T. L., Curran, J. F., Kwok, S. L. Y., Ohlendorf, L., Gianni, E., & Holliger, P. (2025). Trinucleotide substrates under pH–freeze–thaw cycles enable open-ended exponential RNA replication by a polymerase ribozyme. *Nature Chemistry*, 17(7), 1129-1137. [doi:10.1038/s41557-025-01830-y](https://doi.org/10.1038/s41557-025-01830-y)

Barkai, N., & Leibler, S. (1997). Robustness in simple biochemical networks. *Nature*, 387(6636), 913-917. [doi:10.1038/43199](https://doi.org/10.1038/43199)

Barrangou, R., Fremaux, C., Deveau, H., Richards, M., Boyaval, P., Moineau, S., Romero, D. A., & Horvath, P. (2007). CRISPR provides acquired resistance against viruses in prokaryotes. *Science*, 315(5819), 1709-1712. [doi:10.1126/science.1138140](https://doi.org/10.1126/science.1138140)

Berg, H. C., & Purcell, E. M. (1977). Physics of chemoreception. *Biophysical Journal*, 20(2), 193-219. [doi:10.1016/S0006-3495(77)85544-6](https://doi.org/10.1016/S0006-3495%2877%2985544-6)

Bialek, W., & Setayeshgar, S. (2005). Physical limits to biochemical signaling. *Proceedings of the National Academy of Sciences*, 102(29), 10040-10045. [doi:10.1073/pnas.0504321102](https://doi.org/10.1073/pnas.0504321102)

Brahmer, J., et al. (2015). Nivolumab versus docetaxel in advanced squamous-cell non-small-cell lung cancer. *New England Journal of Medicine*, 373(2), 123-135. [doi:10.1056/NEJMoa1504627](https://doi.org/10.1056/NEJMoa1504627)

Campos, M., Surovtsev, I. V., Kato, S., Paintdakhi, A., Beltran, B., Ebmeier, S. E., & Jacobs-Wagner, C. (2014). A constant size extension drives bacterial cell size homeostasis. *Cell*, 159(6), 1433-1446. [doi:10.1016/j.cell.2014.11.022](https://doi.org/10.1016/j.cell.2014.11.022)

Cherry, J. L., & Adler, F. R. (2000). How to make a biological switch. *Journal of Theoretical Biology*, 203(2), 117-133. [doi:10.1006/jtbi.2000.1068](https://doi.org/10.1006/jtbi.2000.1068)

Coale, T. H., et al. (2024). Nitrogen-fixing organelle in a marine alga. *Science*, 384(6692), 217-222. [doi:10.1126/science.adk1075](https://doi.org/10.1126/science.adk1075)

Daffis, S., et al. (2010). 2'-O methylation of the viral mRNA cap evades host restriction by IFIT family members. *Nature*, 468(7322), 452-456. [doi:10.1038/nature09489](https://doi.org/10.1038/nature09489)

Deveau, H., et al. (2008). Phage response to CRISPR-encoded resistance in *Streptococcus thermophilus*. *Journal of Bacteriology*, 190(4), 1390-1400. [doi:10.1128/JB.01412-07](https://doi.org/10.1128/JB.01412-07)

Drake, J. W. (1991). A constant rate of spontaneous mutation in DNA-based microbes. *Proceedings of the National Academy of Sciences*, 88(16), 7160-7164. [doi:10.1073/pnas.88.16.7160](https://doi.org/10.1073/pnas.88.16.7160)

Dunn, G. P., Bruce, A. T., Ikeda, H., Old, L. J., & Schreiber, R. D. (2002). Cancer immunoediting: From immunosurveillance to tumor escape. *Nature Immunology*, 3(11), 991-998. [doi:10.1038/ni1102-991](https://doi.org/10.1038/ni1102-991)

Eigen, M. (1971). Selforganization of matter and the evolution of biological macromolecules. *Die Naturwissenschaften*, 58(10), 465-523. [doi:10.1007/BF00623322](https://doi.org/10.1007/BF00623322)

Ellis, H. M., & Horvitz, H. R. (1986). Genetic control of programmed cell death in the nematode *C. elegans*. *Cell*, 44(6), 817-829. [doi:10.1016/0092-8674(86)90004-8](https://doi.org/10.1016/0092-8674%2886%2990004-8)

Fiers, W., et al. (1976). Complete nucleotide sequence of bacteriophage MS2 RNA: Primary and secondary structure of the replicase gene. *Nature*, 260(5551), 500-507. [doi:10.1038/260500a0](https://doi.org/10.1038/260500a0)

Furshpan, E. J., & Potter, D. D. (1959). Transmission at the giant motor synapses of the crayfish. *The Journal of Physiology*, 145(2), 289-325. [doi:10.1113/jphysiol.1959.sp006143](https://doi.org/10.1113/jphysiol.1959.sp006143)

Gardner, T. S., Cantor, C. R., & Collins, J. J. (2000). Construction of a genetic toggle switch in *Escherichia coli*. *Nature*, 403(6767), 339-342. [doi:10.1038/35002131](https://doi.org/10.1038/35002131)

Gianni, E., Kwok, S. L. Y., Wan, C. J. K., Goeij, K., Clifton, B. E., Colizzi, E. S., Attwater, J., & Holliger, P. (2026). A small polymerase ribozyme that can synthesize itself and its complementary strand. *Science*, 391(6789), 1022-1028. [doi:10.1126/science.adt2760](https://doi.org/10.1126/science.adt2760)

Giger, G. H., et al. (2024). Inducing novel endosymbioses by implanting bacteria in fungi. *Nature*, 635(8038), 415-422. [doi:10.1038/s41586-024-08010-x](https://doi.org/10.1038/s41586-024-08010-x)

Gilbert, W. (1986). Origin of life: The RNA world. *Nature*, 319(6055), 618. [doi:10.1038/319618a0](https://doi.org/10.1038/319618a0)

Glass, L., & Kauffman, S. A. (1973). The logical analysis of continuous, non-linear biochemical control networks. *Journal of Theoretical Biology*, 39(1), 103-129. [doi:10.1016/0022-5193(73)90208-7](https://doi.org/10.1016/0022-5193%2873%2990208-7)

Goldstein, J. C., Waterhouse, N. J., Juin, P., Evan, G. I., & Green, D. R. (2000). The coordinate release of cytochrome c during apoptosis is rapid, complete and kinetically invariant. *Nature Cell Biology*, 2(3), 156-162. [doi:10.1038/35004029](https://doi.org/10.1038/35004029)

Goodenough, D. A., & Paul, D. L. (2009). Gap junctions. *Cold Spring Harbor Perspectives in Biology*, 1(1), a002576. [doi:10.1101/cshperspect.a002576](https://doi.org/10.1101/cshperspect.a002576)

Hanahan, D., & Weinberg, R. A. (2011). Hallmarks of cancer: The next generation. *Cell*, 144(5), 646-674. [doi:10.1016/j.cell.2011.02.013](https://doi.org/10.1016/j.cell.2011.02.013)

Harada, R., et al. (2026). A hidden archaeal lineage with an ultra-reduced genome retaining only its replicative core. *Current Biology*, 36, 5555-5568. [doi:10.1016/j.cub.2026.09.042](https://doi.org/10.1016/j.cub.2026.09.042)

Herzog, E. D., Aton, S. J., Numano, R., Sakaki, Y., & Tei, H. (2004). Temporal precision in the mammalian circadian system: A reliable clock from less reliable neurons. *Journal of Biological Rhythms*, 19(1), 35-46. [doi:10.1177/0748730403260776](https://doi.org/10.1177/0748730403260776)

Hopfield, J. J. (1974). Kinetic proofreading: A new mechanism for reducing errors in biosynthetic processes requiring high specificity. *Proceedings of the National Academy of Sciences*, 71(10), 4135-4139. [doi:10.1073/pnas.71.10.4135](https://doi.org/10.1073/pnas.71.10.4135)

Horvath, P., et al. (2008). Diversity, activity, and evolution of CRISPR loci in *Streptococcus thermophilus*. *Journal of Bacteriology*, 190(4), 1401-1412. [doi:10.1128/JB.01415-07](https://doi.org/10.1128/JB.01415-07)

Huang, M. E., et al. (1988). Use of all-trans retinoic acid in the treatment of acute promyelocytic leukemia. *Blood*, 72(2), 567-572. [doi:10.1182/blood.V72.2.567.567](https://doi.org/10.1182/blood.V72.2.567.567)

Hutchison, C. A., et al. (2016). Design and synthesis of a minimal bacterial genome. *Science*, 351(6280), aad6253. [doi:10.1126/science.aad6253](https://doi.org/10.1126/science.aad6253)

Iwai, Y., Ishida, M., Tanaka, Y., Okazaki, T., Honjo, T., & Minato, N. (2002). Involvement of PD-L1 on tumor cells in the escape from host immune system and tumor immunotherapy by PD-L1 blockade. *Proceedings of the National Academy of Sciences*, 99(19), 12293-12297. [doi:10.1073/pnas.192461099](https://doi.org/10.1073/pnas.192461099)

Jaiswal, S., et al. (2009). CD47 is upregulated on circulating hematopoietic stem cells and leukemia cells to avoid phagocytosis. *Cell*, 138(2), 271-285. [doi:10.1016/j.cell.2009.05.046](https://doi.org/10.1016/j.cell.2009.05.046)

Jannasch, H. W., & Mottl, M. J. (1985). Geomicrobiology of deep-sea hydrothermal vents. *Science*, 229(4715), 717-725. [doi:10.1126/science.229.4715.717](https://doi.org/10.1126/science.229.4715.717)

Karnkowska, A., et al. (2016). A eukaryote without a mitochondrial organelle. *Current Biology*, 26(10), 1274-1284. [doi:10.1016/j.cub.2016.03.053](https://doi.org/10.1016/j.cub.2016.03.053)

Kerr, J. F. R., Wyllie, A. H., & Currie, A. R. (1972). Apoptosis: A basic biological phenomenon with wide-ranging implications in tissue kinetics. *British Journal of Cancer*, 26(4), 239-257. [doi:10.1038/bjc.1972.33](https://doi.org/10.1038/bjc.1972.33)

Korobkova, E., Emonet, T., Vilar, J. M. G., Shimizu, T. S., & Cluzel, P. (2004). From molecular noise to behavioural variability in a single bacterium. *Nature*, 428(6982), 574-578. [doi:10.1038/nature02404](https://doi.org/10.1038/nature02404)

Larralde, R., Robertson, M. P., & Miller, S. L. (1995). Rates of decomposition of ribose and other sugars: Implications for chemical evolution. *Proceedings of the National Academy of Sciences*, 92(18), 8158-8160. [doi:10.1073/pnas.92.18.8158](https://doi.org/10.1073/pnas.92.18.8158)

Lo-Coco, F., et al. (2013). Retinoic acid and arsenic trioxide for acute promyelocytic leukemia. *New England Journal of Medicine*, 369(2), 111-121. [doi:10.1056/NEJMoa1300874](https://doi.org/10.1056/NEJMoa1300874)

Majeti, R., et al. (2009). CD47 is an adverse prognostic factor and therapeutic antibody target on human acute myeloid leukemia stem cells. *Cell*, 138(2), 286-299. [doi:10.1016/j.cell.2009.05.045](https://doi.org/10.1016/j.cell.2009.05.045)

Marraffini, L. A., & Sontheimer, E. J. (2010). Self versus non-self discrimination during CRISPR RNA-directed immunity. *Nature*, 463(7280), 568-571. [doi:10.1038/nature08703](https://doi.org/10.1038/nature08703)

Mattingly, H. H., Kamino, K., Ong, J., Kottou, R., Emonet, T., & Machta, B. B. (2026). *E. coli* chemosensing accuracy is not limited by stochastic molecule arrivals. *Nature Physics*, 22(1), 123-130. [doi:10.1038/s41567-025-03111-4](https://doi.org/10.1038/s41567-025-03111-4)

Mitchell, P. (1961). Coupling of phosphorylation to electron and hydrogen transfer by a chemi-osmotic type of mechanism. *Nature*, 191(4784), 144-148. [doi:10.1038/191144a0](https://doi.org/10.1038/191144a0)

Mojica, F. J. M., Díez-Villaseñor, C., García-Martínez, J., & Almendros, C. (2009). Short motif sequences determine the targets of the prokaryotic CRISPR defence system. *Microbiology*, 155(3), 733-740. [doi:10.1099/mic.0.023960-0](https://doi.org/10.1099/mic.0.023960-0)

Nagoshi, E., Saini, C., Bauer, C., Laroche, T., Naef, F., & Schibler, U. (2004). Circadian gene expression in individual fibroblasts: Cell-autonomous and self-sustained oscillators pass time to daughter cells. *Cell*, 119(5), 693-705. [doi:10.1016/j.cell.2004.11.015](https://doi.org/10.1016/j.cell.2004.11.015)

Nealson, K. H., Platt, T., & Hastings, J. W. (1970). Cellular control of the synthesis and activity of the bacterial luminescent system. *Journal of Bacteriology*, 104(1), 313-322. [doi:10.1128/jb.104.1.313-322.1970](https://doi.org/10.1128/jb.104.1.313-322.1970)

Nissen, P., Hansen, J., Ban, N., Moore, P. B., & Steitz, T. A. (2000). The structural basis of ribosome activity in peptide bond synthesis. *Science*, 289(5481), 920-930. [doi:10.1126/science.289.5481.920](https://doi.org/10.1126/science.289.5481.920)

Novick, A., & Weiner, M. (1957). Enzyme induction as an all-or-none phenomenon. *Proceedings of the National Academy of Sciences*, 43(7), 553-566. [doi:10.1073/pnas.43.7.553](https://doi.org/10.1073/pnas.43.7.553)

Ozbudak, E. M., Thattai, M., Lim, H. N., Shraiman, B. I., & van Oudenaarden, A. (2004). Multistability in the lactose utilization network of *Escherichia coli*. *Nature*, 427(6976), 737-740. [doi:10.1038/nature02298](https://doi.org/10.1038/nature02298)

Papastavrou, N., Horning, D. P., & Joyce, G. F. (2024). RNA-catalyzed evolution of catalytic RNA. *Proceedings of the National Academy of Sciences*, 121(11), e2321592121. [doi:10.1073/pnas.2321592121](https://doi.org/10.1073/pnas.2321592121)

Pasparakis, M., & Vandenabeele, P. (2015). Necroptosis and its role in inflammation. *Nature*, 517(7534), 311-320. [doi:10.1038/nature14191](https://doi.org/10.1038/nature14191)

Pomerening, J. R., Sontag, E. D., & Ferrell, J. E., Jr. (2003). Building a cell cycle oscillator: Hysteresis and bistability in the activation of Cdc2. *Nature Cell Biology*, 5(4), 346-351. [doi:10.1038/ncb954](https://doi.org/10.1038/ncb954)

Powner, M. W., Gerland, B., & Sutherland, J. D. (2009). Synthesis of activated pyrimidine ribonucleotides in prebiotically plausible conditions. *Nature*, 459(7244), 239-242. [doi:10.1038/nature08013](https://doi.org/10.1038/nature08013)

Proenca, A. M., Rang, C. U., Buetz, C., Shi, C., & Chao, L. (2018). Age structure landscapes emerge from the equilibrium between aging and rejuvenation in bacterial populations. *Nature Communications*, 9, 3722. [doi:10.1038/s41467-018-06154-9](https://doi.org/10.1038/s41467-018-06154-9)

Rath, S., et al. (2021). MitoCarta3.0: An updated mitochondrial proteome now with sub-organelle localization and pathway annotations. *Nucleic Acids Research*, 49(D1), D1541-D1547. [doi:10.1093/nar/gkaa1011](https://doi.org/10.1093/nar/gkaa1011)

Ricardo, A., Carrigan, M. A., Olcott, A. N., & Benner, S. A. (2004). Borate minerals stabilize ribose. *Science*, 303(5655), 196. [doi:10.1126/science.1092464](https://doi.org/10.1126/science.1092464)

Rock, K. L., & Kono, H. (2008). The inflammatory response to cell death. *Annual Review of Pathology: Mechanisms of Disease*, 3, 99-126. [doi:10.1146/annurev.pathmechdis.3.121806.151456](https://doi.org/10.1146/annurev.pathmechdis.3.121806.151456)

Sachet, M., Liang, Y. Y., & Oehler, R. (2017). The immune response to secondary necrotic cells. *Apoptosis*, 22(10), 1189-1204. [doi:10.1007/s10495-017-1413-z](https://doi.org/10.1007/s10495-017-1413-z)

Schaaper, R. M. (1993). Base selection, proofreading, and mismatch repair during DNA replication in *Escherichia coli*. *Journal of Biological Chemistry*, 268(32), 23762-23765. [doi:10.1016/s0021-9258(20)80446-3](https://doi.org/10.1016/s0021-9258%2820%2980446-3)

Schmidt-Rohr, K. (2015). Why combustions are always exothermic, yielding about 418 kJ per mole of O₂. *Journal of Chemical Education*, 92(12), 2094-2099. [doi:10.1021/acs.jchemed.5b00333](https://doi.org/10.1021/acs.jchemed.5b00333)

Schoenheimer, R. (1942). *The Dynamic State of Body Constituents*. Cambridge, MA: Harvard University Press. [Internet Archive](https://archive.org/details/dynamicstateofbo0000rudo)

Sha, W., Moore, J., Chen, K., Lassaletta, A. D., Yi, C.-S., Tyson, J. J., & Sible, J. C. (2003). Hysteresis drives cell-cycle transitions in *Xenopus laevis* egg extracts. *Proceedings of the National Academy of Sciences*, 100(3), 975-980. [doi:10.1073/pnas.0235349100](https://doi.org/10.1073/pnas.0235349100)

Si, F., Le Treut, G., Sauls, J. T., Vadia, S., Levin, P. A., & Jun, S. (2019). Mechanistic origin of cell-size control and homeostasis in bacteria. *Current Biology*, 29(11), 1760-1770.e7. [doi:10.1016/j.cub.2019.04.062](https://doi.org/10.1016/j.cub.2019.04.062)

Soifer, I., Robert, L., & Amir, A. (2016). Single-cell analysis of growth in budding yeast and bacteria reveals a common size regulation strategy. *Current Biology*, 26(3), 356-361. [doi:10.1016/j.cub.2015.11.067](https://doi.org/10.1016/j.cub.2015.11.067)

Stewart, E. J., Madden, R., Paul, G., & Taddei, F. (2005). Aging and death in an organism that reproduces by morphologically symmetric division. *PLoS Biology*, 3(2), e45. [doi:10.1371/journal.pbio.0030045](https://doi.org/10.1371/journal.pbio.0030045)

Strogatz, S. H. (2015). *Nonlinear Dynamics and Chaos* (2nd ed.). Boulder, CO: Westview Press. [2018 reissue: doi:10.1201/9780429492563](https://doi.org/10.1201/9780429492563)

Sulston, J. E., Schierenberg, E., White, J. G., & Thomson, J. N. (1983). The embryonic cell lineage of the nematode *Caenorhabditis elegans*. *Developmental Biology*, 100(1), 64-119. [doi:10.1016/0012-1606(83)90201-4](https://doi.org/10.1016/0012-1606%2883%2990201-4)

Sung, W., Ackerman, M. S., Miller, S. F., Doak, T. G., & Lynch, M. (2012). Drift-barrier hypothesis and mutation-rate evolution. *Proceedings of the National Academy of Sciences*, 109(45), 18488-18492. [doi:10.1073/pnas.1216223109](https://doi.org/10.1073/pnas.1216223109)

Taheri-Araghi, S., Bradde, S., Sauls, J. T., Hill, N. S., Levin, P. A., Paulsson, J., Vergassola, M., & Jun, S. (2015). Cell-size control and homeostasis in bacteria. *Current Biology*, 25(3), 385-391. [doi:10.1016/j.cub.2014.12.009](https://doi.org/10.1016/j.cub.2014.12.009)

Tang, H. L., et al. (2012). Cell survival, DNA damage, and oncogenic transformation after a transient and reversible apoptotic response. *Molecular Biology of the Cell*, 23(12), 2240-2252. [doi:10.1091/mbc.e11-11-0926](https://doi.org/10.1091/mbc.e11-11-0926)

Tang, H. M., & Tang, H. L. (2018). Anastasis: Recovery from the brink of cell death. *Royal Society Open Science*, 5(9), 180442. [doi:10.1098/rsos.180442](https://doi.org/10.1098/rsos.180442)

Topalian, S. L., et al. (2012). Safety, activity, and immune correlates of anti-PD-1 antibody in cancer. *New England Journal of Medicine*, 366(26), 2443-2454. [doi:10.1056/NEJMoa1200690](https://doi.org/10.1056/NEJMoa1200690)

Vander Heiden, M. G., Cantley, L. C., & Thompson, C. B. (2009). Understanding the Warburg effect: The metabolic requirements of cell proliferation. *Science*, 324(5930), 1029-1033. [doi:10.1126/science.1160809](https://doi.org/10.1126/science.1160809)

Wang, P., Robert, L., Pelletier, J., Dang, W. L., Taddei, F., Wright, A., & Jun, S. (2010). Robust growth of *Escherichia coli*. *Current Biology*, 20(12), 1099-1103. [doi:10.1016/j.cub.2010.04.045](https://doi.org/10.1016/j.cub.2010.04.045)

Waters, C. M., & Bassler, B. L. (2005). Quorum sensing: Cell-to-cell communication in bacteria. *Annual Review of Cell and Developmental Biology*, 21, 319-346. [doi:10.1146/annurev.cellbio.21.012704.131001](https://doi.org/10.1146/annurev.cellbio.21.012704.131001)

Watt, I. N., Montgomery, M. G., Runswick, M. J., Leslie, A. G. W., & Walker, J. E. (2010). Bioenergetic cost of making an adenosine triphosphate molecule in animal mitochondria. *Proceedings of the National Academy of Sciences*, 107(39), 16823-16827. [doi:10.1073/pnas.1011099107](https://doi.org/10.1073/pnas.1011099107)

Welsh, D. K., Yoo, S.-H., Liu, A. C., Takahashi, J. S., & Kay, S. A. (2004). Bioluminescence imaging of individual fibroblasts reveals persistent, independently phased circadian rhythms of clock gene expression. *Current Biology*, 14(24), 2289-2295. [doi:10.1016/j.cub.2004.11.057](https://doi.org/10.1016/j.cub.2004.11.057)

Witz, G., van Nimwegen, E., & Julou, T. (2019). Initiation of chromosome replication controls both division and replication cycles in *E. coli* through a double-adder mechanism. *eLife*, 8, e48063. [doi:10.7554/eLife.48063](https://doi.org/10.7554/eLife.48063)

Yamaguchi, S., Isejima, H., Matsuo, T., Okura, R., Yagita, K., Kobayashi, M., & Okamura, H. (2003). Synchronization of cellular clocks in the suprachiasmatic nucleus. *Science*, 302(5649), 1408-1412. [doi:10.1126/science.1089287](https://doi.org/10.1126/science.1089287)

Yi, T.-M., Huang, Y., Simon, M. I., & Doyle, J. (2000). Robust perfect adaptation in bacterial chemotaxis through integral feedback control. *Proceedings of the National Academy of Sciences*, 97(9), 4649-4653. [doi:10.1073/pnas.97.9.4649](https://doi.org/10.1073/pnas.97.9.4649)

---
