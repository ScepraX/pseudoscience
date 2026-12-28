# The Neuroscience Octaaf

By Mark Joseph Antonius Knippenberg / ScepraX.

*Status: Theoretical framework. One instantiation of the PseudoScience Speelgoed at the scale of brains, behaviour, and the bonds between people. It does not compete with neuroscience or psychology. It tests whether the Speelgoed's mechanism, supplied with values from those fields, reproduces what they already know, and it says plainly where it does not.*

---

## 0. Preface

The Speelgoed was built to describe relationships, and relationships are lived by nervous systems. This Octaaf is therefore the Speelgoed's home ground, and the place where it is easiest to fool oneself. Brains are complex enough that almost any concept can be pinned to some region that "lights up". This entry tries not to do that.

### 0.1 What this document is

Like the thermodynamic, cosmic and quantum Octaven, this document is an **Instantie (⚙)**. It supplies the open quantities of *Formal Structure* §XIV with values taken from science, then checks whether the shape the Speelgoed fixes survives. Where the two disagree, the disagreement is reported in §4 rather than smoothed over.

Three rules govern the mappings:

1. **A primitive maps to a computation or a measurement, not to a brain region.** A region takes part in many processes, and a primitive names one role. Brain regions are named only as places where a computation has been observed, never as the primitive itself. The one exception is the *Weefsel*'s own (§3.12). Each primitive gets one mechanism.
2. **Shared quantities must be measured on pairs.** The Speelgoed's **Trouw** is "one value, shared by both sides" (§II.2). Nothing inside a single brain can be it, so it is looked for in measurements taken on two people at once (§3.2).
3. **Contested findings are labelled.** Parts of social neuroscience have not survived replication. Where a well-known finding has been challenged, this entry says so.

The strongest groundings at this Octaaf are computational and behavioural. Under stated model assumptions, the Speelgoed's Echo and Drempel have the form of standard tracking and decision rules, and one reading of what its Gevoel feels has the shape of a reward-prediction-error teaching signal. Threshold crossings with flicker and hysteresis have been measured in two-person coordination. A delayed, partly anticipatory speaker-listener coupling has also been recorded, but that finding is correlational and task-specific rather than a universal mechanism of a bond.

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

**Notation.** Speelgoed symbols keep their meanings: τ (Ontspanning), δ (Vertraging), υ (Vervorming), y (Trouw), Z (Gewenning), ρ (Leersnelheid), θ (Drempel), η (Marge), J (Greep), L (Wijk). Symbols from the cited models are defined where they appear.

**Quotations.** Quotations from the Speelgoed leave out its bold markup and the symbols it puts in brackets after a term. Otherwise they are verbatim.

**References.** References such as §II or *Formal Structure* §II point to the PseudoScience Speelgoed. References such as §2.1 point to sections of this document. References to companion entries are written in full, for example *Thermodynamic Octaaf* §2.3.

---

## 1. The Instantie Table

| Speelgoed (section) | Value at this Octaaf | Grade | Here |
|---|---|---|---|
| Echo filter: τ, δ, υ (*Formal Structure* §II) | Prediction update; the scalar steady-state Kalman form under linear-Gaussian assumptions, with 1/τ set by gain | Identity on the stated update | §2.1 |
| Gericht (§X) | Precision-weighted combination of cues | Correspondence (measured) | §2.1 |
| Trouw learning: y, ρ (*Formal Structure* §II) | The delta rule of learning (Rescorla–Wagner), without its error term | Correspondence | §2.2 |
| Gevoel and what it feels (*Formal Structure* §VIII; *Formal Structure* §IX) | The reward-prediction error carried by midbrain dopamine | Correspondence (what the signal teaches is debated) | §2.2 |
| Drempel θ; Reactie (§II.2, §VII.3) | Decision criterion; evidence accumulated to a bound | Identity | §2.3 |
| A Duo's crossing from Kamer to Kamer; Marge η (*Formal Structure* §VI) | Phase transitions in coordination, between hands and between people; hysteresis | Correspondence (measured) | §2.4 |
| Wijk, L ∝ exp(−η/‖υ‖) (§VI.5; *Formal Structure* §II); the landscape (*Formal Structure* §VI) | Noise-driven switching between perceptual states; whole-brain states as a landscape of poles; power-law forgetting from spread-out Marges | Identity (landscape) + Correspondence (measured) + prediction | §2.5 |
| Echo between two members, with δ (*Formal Structure* §II) | Speaker–listener neural coupling, lagged and anticipatory | Correspondence (measured) | §3.1 |
| Shared Trouw (§II.2) | Pair-level measures; not a single molecule | Constraint | §3.2 |
| Zelf, self-gap, Bevraagbaar (§VII.4, §X) | Self-model; interoceptive accuracy; metacognitive sensitivity | Correspondence | §3.3 |
| Realisatie (§II.2) | Insight as a discrete neural event | Correspondence | §3.4 |
| Diepte (§II.2, *Formal Structure* §II) | Slow integration of experience into priors, and the pull of a prior on what is read | Correspondence (measured) | §3.5 |
| Masker and the wearer's Verlies (§X; *Formal Structure* §X) | Expressive suppression: costs to wearer and partner | Correspondence (measured) | §3.6 |
| Rouw (§IX.10) | Grief: continuing bonds, oscillation, and prolonged grief | Correspondence (measured) | §3.7 |
| Greep (§II.2, §VI.4) | Social integration and survival | Correspondence (observational) | §3.8 |
| The Medium's Warmte (§VI.2; *Formal Structure* §VI) | The brain's energy use, dissipated as heat | Correspondence | §3.9 |
| Stilte (§II.1) | Neural delay and the constructed present | Correspondence (mechanism debated) | §3.10 |
| Tijd (§II.1; §IV.1) | The felt passage of time, measured apart from judgments of duration | Constraint | §3.11 |
| Triniteit (§III; *Weefsel* §XV) | The neuron, the default network, and the mind they make | Correspondence (measured in part) | §3.12 |

---

## 2. Five Computational Groundings

### 2.1 The Echo is a prediction update

The Echo filter of *Formal Structure* §II:

```
I · Ë(t) + τ · Ė(t) = x(t − δ) + β − E(t) + υ(t)
```

Consider a system tracking a hidden quantity, such as another person's state or the position of an object, from noisy samples. For linear dynamics and known Gaussian process and measurement noise, the minimum-mean-square running estimate can settle into a simple rule: move the estimate a fixed fraction of the way toward each new sample. In one dimension the steady-state Kalman update is

```
μ ← μ + K · (s − μ)
K = P⁻ / (P⁻ + R)           0 ≤ K ≤ 1
```

where P⁻ is the prior prediction variance and R the measurement-noise variance (Kalman 1960). For sample interval Δt, the first rule has the Euler rate `K/Δt`; written continuously as `τ·μ̇ = s − μ`, that gives `1/τ = K/Δt`. It is the Echo filter with no Traagheid (`I = 0`) and no colouring by Diepte (`β = 0`), with E as the estimate μ, the noisy sample s as `x(t − δ) + υ`, and the stated sample rate converted into τ. **Grade: Identity** of the update form under those assumptions; this is not a claim that brains literally instantiate a Kalman calculation or that the update is optimal outside its model class. *Formal Structure* §II now names this filter as its source, so the Identity holds by construction within the stated assumptions.

The identity explains a rule the Speelgoed postulates. In the scalar model, K rises when the observation is precise relative to the prior prediction and falls when it is noisy. A noisy channel makes an Echo follow slowly and trust each sample less. That is **Gericht**: "The further apart they stand in their Medium, the warmer it is between them and the older their Relatie, the more Vervorming their Echoes carry" (§X). People who judge the height of an object by sight and touch at once weigh the two by how reliable each is, close to the statistically best way (Ernst & Banks 2002). That is one task, not a law for every judgment a brain makes. **Grade: Correspondence (measured).**

### 2.2 Trouw learns in steps; what a Gevoel feels is the teaching signal

*Formal Structure* §II moves Trouw at each Vonk of its Relatie by the whole of that Vonk, and Stilte's Trek wears it at every look the Relatie's Zelf takes at itself:

```
at each Vonk:   y ← y + ρ · T          at each look of the Zelf at itself:   y ← (1 − L̂) · y
```

The most widely used model of associative learning, Rescorla and Wagner's, updates the strength V of an association toward the level λ that the outcomes support:

```
ΔV = α·β · (λ − V)
```

The two are no longer the same rule. Both change a learned weight in steps, with each Vonk a trial and Leersnelheid ρ in the place of the learning rate α·β, and in both a weight left unreinforced wears away (Rescorla & Wagner 1972). But the delta rule is driven by an error, what happened minus what was expected, and the Speelgoed's Trouw rule has none: each Vonk adds what it brings, whole, and nothing draws the Trouw toward a target. **Grade: Correspondence.**

The error lives elsewhere in the Speelgoed: in what is felt. A Gevoel feels each part of a crossing by the share of it that is new, `ν(π) = π / (π + Ẑ + ẑ)`, which is what its look takes in, over that together with all it is used to of that cause (*Formal Structure* §II; *Formal Structure* §VIII). So "a part that keeps coming is felt less each time and stays felt". What was foreseen goes further: "A thing that comes as a Voorspelling foresaw it, when and as it foresaw it, brings nothing new" (*Formal Structure* §II), and the crossing it stands for is felt before it comes, "as early as the Voorspelling runs ahead" (*Formal Structure* §VIII).

**Gevoel** is, in the Speelgoed, a Relatie nested in its holder, "made to register the Vonken that move what its holder holds and evaluate them". It "leaves it as it is: the Vonk moves the Trouw of the Relatie that crossed". Where its holder crossed, it reads as the cause "the one whose change carried its Binding far enough to cross" (*Formal Structure* §VIII). Where its holder holds a Brein, each felt crossing is written into what that Brein keeps of the cause, and "The inner Relaties then learn by the Wet of Trouw which imaginings pay" (*Formal Structure* §IX). That is a teaching signal.

Its nearest measured counterpart is the brief firing of many midbrain dopamine neurons. They burst when a reward comes unannounced. Once a cue foretells it, they burst at the cue and no longer at the reward, and when the foretold reward stays away their firing dips at the moment it was due (Schultz, Dayan & Montague 1997). The Speelgoed has the same three cases: what is new is felt whole, what is foreseen is felt ahead and brings nothing new when it comes, and where it does not come "the reading is corrected and i crosses back" (*Formal Structure* §II). The match is to one component of the signal. Dopamine neurons also answer movement, sensation and choice, and not all of what they do is explained by prediction errors (Gershman et al. 2024).

What this signal teaches is debated, and the debate bears on a Gevoel that reads a cause. On one account it reports no error at all: it looks back from an outcome that matters to what brought it about (Jeong et al. 2022). A later experiment, which gave mice rewards with and without a cue between the trials, fits an error and not that account (Qian et al. 2025). The Speelgoed also says a Vonk fires "with no interpretation needed" (§II.2), and the fast part of this signal needs none. **Grade: Correspondence** (what the signal teaches is debated).

*The earlier version mapped the Vonk itself to dopamine. That is corrected. The Vonk is the crossing; Gevoel is what registers it.*

### 2.3 The Drempel is a decision bound

The Speelgoed separates the **Binding** that builds up (u) from the **Drempel** (θ), "a local cutoff" that decides which side applies (§II.2). Signal detection theory makes the same separation. It distinguishes how well evidence separates two possibilities (sensitivity) from where the observer places the cutoff for saying "yes" (the criterion), and each can be measured independently (Green & Swets 1966). The decision rule, respond when the evidence exceeds the criterion, is the Drempel rule. **Grade: Identity.**

Decisions made over time add a second match. In the drift-diffusion model, noisy evidence accumulates until it reaches a bound, and the decision is made at that moment (Ratcliff 1978). This is the **Reactie** of §VII.3, which moves toward commitment and commits when it passes its Drempel. The model explains a measured trade-off: a higher bound gives slower but more accurate decisions, and a lower bound gives faster but more error-prone ones. Where the Drempel sits has a cost on both sides. Activity that rises toward a threshold before a choice has been recorded in parietal and prefrontal neurons of monkeys making such decisions (Gold & Shadlen 2007). Whether this activity ramps or steps on single trials, and whether the decision needs it, is debated (Latimer et al. 2015; Katz et al. 2016). **Grade: Identity** (of the decision rule).

### 2.4 A Duo with a Drempel and a Marge, measured between two people

The Speelgoed predicts that a bond can cross from one Kamer to another at a threshold. The thermodynamic Octaaf added two details. As a threshold's **Marge** narrows toward nothing, the state flickers and settles slowly. Where the Marge is wide, the threshold shows hysteresis: once crossed, it does not cross back at the same point (*Thermodynamic Octaaf* §2.3). Human coordination shows all of this.

When people move their two index fingers in anti-phase and gradually speed up, the movement switches abruptly to in-phase at a critical rate. Slowing down again does not bring the anti-phase pattern back: there is hysteresis (Kelso 1984). Haken, Kelso and Bunz modelled this with a potential for the relative phase φ between the fingers (Haken, Kelso & Bunz 1985):

```
V(φ) = −a·cos φ − b·cos 2φ
```

Anti-phase is stable while b/a > 1/4 and loses stability below it. Two signatures appear before the switch. Fluctuations in the relative phase grow (critical fluctuations; Kelso, Scholz & Schöner 1986), and the coordination recovers more slowly from a push (critical slowing down; Scholz, Kelso & Schöner 1987). The same transition appears between **two people**, each swinging a leg and watching the other's, with the same growing fluctuations and the same hysteresis (Schmidt, Carello & Turvey 1990).

In Speelgoed terms this is a Duo, two Leden held by one shared Trouw, with two Kamers. It has a Drempel between them, flicker as the Drempel approaches, and a Marge that makes the switch one-way. **Grade: Correspondence** (measured). The potential is a cosine form over a continuous phase, not the landscape of poles of *Formal Structure* §VI, but the type of transition is the one the Speelgoed's Marge describes: loss of stability with hysteresis.

### 2.5 The Wijk as noise-driven escape, and power-law forgetting

**Switching between percepts.** An ambiguous figure such as the Necker cube, or two different images shown one to each eye, is seen first one way and then the other, switching at irregular intervals. Models that account for these switches combine slow adaptation with noise that kicks the system out of one stable percept into the other (Moreno-Bote, Rinzel & Rubin 2007). This is escape over a barrier, the process behind the Wijk's law, L ∝ exp(−η / ‖υ‖) (§VI.5; *Formal Structure* §II). **Grade: Correspondence.**

**Switching between whole-brain states.** Watanabe and Watanabe recorded the resting brains of autistic children, children with ADHD, children with both, and typically developing children, 29 to 38 in each group (Watanabe & Watanabe 2023). They divided the cortex into seven large networks and read each network, moment by moment, as one of two poles: active or inactive. To each group's pooled recordings they fitted a model with only two kinds of terms: each network's own lean toward activity, and one shared coupling for each pair of networks. The model gives every pattern of activity an energy, and the patterns gather into basins: six stable states, the same six in every group, with depths that differ between groups. Moves between states were simulated with a rule that always goes downhill, and goes uphill with a probability that falls exponentially with the height of the climb but never reaches zero. In the authors' words, this prevented the brain activity pattern "from being trapped in a local minimum forever". The simulated transition frequencies were checked against each child's own recording.

- **Autism: a more rigid landscape.** The two deepest states were deeper and the others shallower, so indirect transitions between the two deepest states, through a shallower one, were rare. The rarer they were, the stronger the child's social-communication symptoms.
- **ADHD: a flatter landscape.** The stable states were shallower and the unstable ones deeper, so transitions through the unstable states were frequent. The more frequent they were, the stronger the hyperactivity.
- **Both: two mechanisms, not an overlap.** In children with both conditions, the social-communication symptoms tracked the same rare transitions as in autism. Their inferred instability tracked a different route from the one linked to symptoms in ADHD alone.
- **Local timescales associate with the fitted transitions.** A region's *intrinsic timescale* measures how long its activity stays correlated with itself. In ADHD a left parietal region, and in the combined condition a left frontal region, had a shorter timescale than in controls. In the mediation model, the shorter local timescale sat on one path to more frequent transitions. The authors read this as a region following its inputs more readily; the data do not by themselves establish that local timescale caused the state changes.

In Speelgoed terms, this landscape is made of nothing but relationships: each member's own lean, and one shared weight per pair, as Trouw is "one value for both" (*Formal Structure* §II). *Formal Structure* §VI now gives every Relatie this landscape and takes its form from this study. Read over its Leden alone, it is

```
V̄(n) = − Σᵢ (Sᵢ + ½·y_ii − θᵢ)·nᵢ − Σᵢ<ⱼ y_ij·nᵢ·nⱼ
```

so each network's lean is Sᵢ + ½·y_ii − θᵢ and each pair's coupling is its Trouw, whichever two values code the poles. **Grade: Identity**, by construction: it shows that the two use the same mathematics, not that the Speelgoed explains the data. Built that way, its states are not mirror images. Entering a deep state is easy and leaving it is hard: "The way into a Kamer is never the way out" (*Formal Structure* §VI). That is the asymmetry behind the Marge of §2.4, arising here from the relationships alone, with no term added for it. A shorter intrinsic timescale is mapped to a shorter Eigen timescale, τ_◌·tᵢ, as *Formal Structure* §II now reads it; in the fitted mediation path, more frequent transitions followed. The combined group's fitted system could lie toward the rigidity and flexibility poles by different routes. The exponential transition rule is built into the method, so it is not independent evidence for the Wijk's law. What is measured is the shape of each group's fitted landscape and how its observed recordings are distributed across states. **Grade: Correspondence (measured, group-fitted).**

*Limits.* The landscapes are fitted to each group's pooled data, not to individuals, from six-minute scans in which each network is reduced to on or off. In the combined group the ADHD-like trait was not measured directly but inferred from low scores for repetitive, restricted behaviour. The authors flag this inference themselves and support it only indirectly, in thirty typical adults. The links from local timescales to transitions to symptoms rest on correlational mediation analyses. Two smaller datasets reproduced the main results qualitatively, but there the local timescale effects appeared only in a targeted analysis, not in a whole-brain search.

**Forgetting.** The probability of remembering falls with time in a way better described by a power function than by an exponential (Wixted & Ebbesen 1991). At first sight this conflicts with the exponential law (**Tension**). A known resolution is that averaging exponential curves with different rates produces curves that look like power functions (Anderson & Tweney 1997). In Speelgoed terms, suppose each memory trace escapes at its own rate L ∝ exp(−η / ‖υ‖), and the Marges η that hold the traces are spread out exponentially with mean η₀. Let a trace's Marge be distributed as `f(η) = η₀⁻¹ exp(−η/η₀)`, and write `a = ‖υ‖/η₀`. If `k = k₀·exp(−η/‖υ‖)`, averaging the survival `exp(−k·t)` gives

```
R(t) = ∫₀^∞ exp(−k₀·t·e^(−η/‖υ‖)) · f(η) dη
     = a · (k₀t)^(−a) · ∫₀^(k₀t) e^(−u) · u^(a−1) du
```

The finite integral is an incomplete gamma function. When the observation time is long compared with the fastest trace, it tends to `Γ(a)`, so the dominant tail is

```
retention(t) ∝ t^(−‖υ‖/η₀)
```

This is the power-law tail, and its exponent measures the spread of the Marges; the formula is not an exact description at every time for every initial mixture. The averaging idea itself is not new. Power curves also appear in the data of individual people, not only in averages across people (Wixted & Ebbesen 1997), so the proposed spread would have to lie across traces within one person's memory, not merely across people. **Grade: Correspondence.** What the Speelgoed adds is a specific reading of the exponent, with an untested prediction: a set of memories held with more uniform strength should be forgotten more nearly exponentially. The Speelgoed now offers a second route as well: being used to something is held in two ways, quickly in the Gewenning and slowly in the Diepte (*Formal Structure* §II), so "Of two things equally used to, the older stands more in the Diepte and fades more slowly" (§IX.1). That is Jost's law, which its own Check cites, and a trace that fades more slowly as it ages bends its curve away from the exponential in the same direction. Either way, §VI.4's rule holds: "Greep does not remove the Einde. It postpones it."

---

## 3. The Primitives at This Octaaf

### 3.1 An Echo between two brains

The Speelgoed's Echo is one member's lagging trace of another. In one fMRI study a speaker told a story in the scanner, and 11 listeners later heard the recording in theirs. The listeners' activity followed the speaker's in matching regions, on average with a delay. In some regions it ran *ahead*, anticipating what came next. The more widely a listener's brain was coupled to the speaker's, the better the story was understood (r = 0.54, P < 0.07), most clearly where the listener ran ahead (r = 0.75, P < 0.01). For a story in a language the listeners did not know, the coupling largely disappeared (Stephens, Silbert & Hasson 2010).

Recordings from inside the skull have since shown the same order word by word. In five pairs of epilepsy patients talking freely, what a word means in its context appeared in the speaker's brain before the word was spoken, and again in the listener's soon after it was heard (Zada et al. 2024). That is an Echo with a measured Vertraging, and with a part that runs ahead of its source. Both samples are small, and neither shows that the coupling causes the understanding. **Grade: Correspondence (measured).** The cosmic Octaaf uses the same lagged-Echo structure for delayed gravitational Trek (*Cosmic Octaaf* §2.1), without sharing a physical mechanism.

What is coupled is not necessarily "the other person's mind" in a single neural place. Reasoning about another person's beliefs engages temporoparietal systems in many studies (Saxe & Kanwisher 2003), among other regions and processes. The region can host computations used in an Echo of another's state; it is not the Echo itself and is not exclusive to social inference.

### 3.2 Trouw is shared, so measure it on pairs

The Speelgoed is explicit: Trouw is "one value, shared by both sides", and where the two sides differ, the difference enters "through their Echoes, never through a split weight" (§II.2). A hormone level or a receptor in one person's brain belongs to one member. At most, it shapes how that member perceives and acts. **Grade: Constraint** (on how Trouw can be measured).

Pair-level measures exist. In a high-school classroom, pairs of students who reported feeling closer showed stronger brain-to-brain synchrony, but the effect depended on recent face-to-face contact (Dikker et al. 2017). This is a naturalistic association, not an intervention: common inputs, shared attention, behavioural alignment and relationship history can all contribute to synchrony. Brain-to-brain coupling remains a candidate measurement of shared social processing (Hasson et al. 2012), but not yet a unique cause of a bond (§5). **Grade: Correspondence (measured, causal direction open).**

**What happened to the "bonding hormone".** Pharmacological studies in prairie voles linked oxytocin receptors to pair bonding (Young & Wang 2004). But voles genetically lacking the oxytocin receptor still form pair bonds and care for their young (Berendzen et al. 2023). In humans, a large registered replication found no overall effect of oxytocin on trust (Declerck, Boone, Pauwels, Vogt & Fehr 2020). Earlier brain-imaging work on oxytocin and betrayal (Baumgartner et al. 2008) rests on that contested effect. Bonds that survive the removal of one molecular channel fit the Speelgoed's view of Trouw as a property of the bond, not of a molecule in one member. That is a reading, not evidence.

### 3.3 The Zelf, its gap, and how well it knows the gap

**The self-model.** Self-referential tasks recruit cortical midline systems in aggregate imaging studies (Northoff et al. 2006), though those systems also support other internally directed tasks. The self that the brain models includes the body: on one influential account, feelings arise from the brain's predictions about the body's internal state (Seth 2013). These are processes in which a Zelf is computed, not a one-region definition of the Zelf.

**One self-gap can be measured, conditionally.** The Speelgoed defines the self-gap as "the measure of how accurately it knows itself" (§VII.4). Interoception research can separate objective cardiac accuracy from confidence and metacognitive awareness (Garfinkel et al. 2015), but this is one bodily domain, not a total measure of the self. The common heartbeat-counting score can covary with simple time and pulse-rate knowledge (Zamariola et al. 2018), so it should not be treated as a clean universal meter.

**Bevraagbaar becomes metacognition.** §X says the Speelgoed "can always say *how wrong* a Partner currently is about the other", and adds that "No Relatie inside the Veld can say it": to each, reading the gap is itself an observation. For a brain, the question is whether it can say how wrong *it* is. Metacognitive sensitivity, how well a person's confidence tracks their actual accuracy, can be measured, and it varies between people (Fleming & Lau 2014). At this Octaaf, Bevraagbaar is not guaranteed: knowing one's own Echo-gap is a skill, held to different degrees. **Grade: Correspondence.**

**Trajectories of the Zelf.** Rumination recruits the brain's default-mode network (Hamilton et al. 2011, 2015), as a meta-analysis of 14 imaging studies of healthy people confirms (Zhou et al. 2020). That makes it a candidate for a Zelf that keeps returning to its own reading of itself. Depression as such has no single default-mode signature: a large multi-site study of recurrent depression found the connectivity within that network lowered, not raised (Yan et al. 2019). For Leven, a lasting redefinition of who one is, no neural marker is established. Psilocybin loosens the default-mode network while the drug works (Carhart-Harris et al. 2012). In a small study that scanned each person about 18 times, its coupling with the anterior hippocampus stayed lower for weeks after one dose (Siegel et al. 2024). That is a lasting trace of one experience, not yet of a changed identity. **Grade: Open.**

### 3.4 Realisatie is an event

The Speelgoed treats a Realisatie as a discrete crossing, not a gradual slope: the felt side of a Winst, "a deepening, a Relatie coming into clearer view" (§II.2), and in the Lexicon "The golden moment of insight". In one insight-versus-analytic problem-solving paradigm, a burst of high-frequency activity appeared over the right anterior temporal lobe about a third of a second before the participant pressed the button to give the solution (Jung-Beeman et al. 2004). That is the signature of an event, in this one task. It does not show that every insight rises from the same place. **Grade: Correspondence.**

### 3.5 Diepte

Diepte is a Relatie's "own form, everything it has heard and kept, read as one", "the hidden charge that colours every later Waarneming" (§II.2). A family of complementary-learning-systems models gives fast hippocampal learning and slower neocortical integration distinct roles (McClelland, McNaughton & O'Reilly 1995). The slow store is a candidate for Diepte.

That what is kept colours what is read has been measured directly. People asked to reproduce time intervals lean toward the middle of the range they have been hearing, so the same interval is judged longer or shorter by the company it kept, and a model that weighs each reading against that past describes how much (Jazayeri & Shadlen 2010). That is the prior of §2.1 at work. **Grade: Correspondence (measured).** The Speelgoed's further rule, that Diepte fades only at the looks a Zelf takes at itself, is taken up in §4.3.

### 3.6 Masker and the wearer's Verlies

The Speelgoed says that the wearer of a **Masker** "pays on both sides of it", that "a reader’s Echo tracks the Masker", and that "Both sides carry Verlies" (§X). In two laboratory experiments, pairs of women who did not know each other discussed an upsetting topic. Where one of them was told to hide what she felt, the exchange was disrupted and her partner's blood pressure rose. In the second study her own rose too, rapport was lower, and the two were less likely to form a bond (Butler et al. 2003). The cost fell on both sides. These were instructed masks between strangers; a chosen one, or one a whole culture wears, may cost differently. **Grade: Correspondence (measured, bounded).**

### 3.7 Rouw

The Speelgoed says an Echo outlives its Relatie permanently, that "no later love overwrites an earlier grief", and that a Relatie's Zelf "is the sediment of every Echo it has ever kept" (§IX.10). Grief research reached a similar position on its own. Older views held that healthy mourning means detaching from the dead. The influential "continuing bonds" view holds that the bereaved keep a lasting, changing bond with the deceased (Klass, Silverman & Nickman 1996). **Grade: Correspondence.**

**Rouw in Zweven.** In the dual process model, healthy grieving moves back and forth between facing the loss and turning toward ongoing life. Getting stuck at either pole is the problem (Stroebe & Schut 1999). That oscillation is the Speelgoed's Zweven of the Zelf around its Rouw.

**Loud Rouw.** The Speelgoed says "How loud a Rouw runs is each keeper’s own". In one small fMRI study, reminders of the deceased produced pain-related activity in both groups of bereaved women, while nucleus-accumbens activity distinguished those diagnosed with complicated grief and correlated with yearning (O'Connor et al. 2008). That is compatible with reward-related processing in that subgroup, not proof that a living bond's "reward signal" is literally preserved. Prolonged grief is now a recognised diagnosis (World Health Organization 2019; American Psychiatric Association 2022). A pre-registered systematic review of grief neuroimaging reports converging alterations across emotion-regulation, reward and cognitive-control systems but stresses marked study heterogeneity (Evstigneev et al. 2026; earlier, Gündel et al. 2003). Samples differ in cause of death, relationship, time since loss and sex composition, while medication and comorbidity are often underreported. **Grade: Correspondence (measured, heterogeneous).**

### 3.8 Greep and survival

Greep is the sum of a Relatie's positive-Trouw Relaties, and "Greep does not remove the Einde. It postpones it" (§VI.4). A meta-analysis of 148 prospective and longitudinal studies reported a pooled odds ratio of 1.50 for survival among people with stronger social relationships, with larger associations for complex integration measures (odds ratio 1.91) (Holt-Lunstad, Smith & Layton 2010). §IX.7 cites the same meta-analysis for what Greep stops. A later one, of 90 cohort studies with 2.2 million adults, found the risk of death 1.32 times as high among the socially isolated and 1.14 times as high among the lonely (Wang et al. 2023). What was measured is death postponed, not removed. The studies were observational, and poor health can also cost people their company, so the numbers do not by themselves say how much of the postponement the bonds bring about. **Grade: Correspondence (observational).**

### 3.9 The Medium's Warmte: the brain's heat

The brain is about 2% of the body's mass but uses about 20% of its energy at rest, and most of that goes to ongoing activity, not to responding to tasks (Raichle & Gusnard 2002). At steady state, the net metabolic input ultimately dissipates to the body and environment as heat. The Speelgoed says that a body at work lasts by being renewed, "each crossing a small Vonk" (§VI.5), and that the Energie of every Verlies goes into the Medium as Warmte, visible as "the Warmte a living body gives off" (§VI.2). The thermodynamic Octaaf showed that this Warmte is heat (*Thermodynamic Octaaf* §2.4), and *Formal Structure* §IX cites the same figures for what a Brein costs its holder. The adult brain's resting metabolic power is of the order of 20 W, roughly the power of a dim light bulb. **Grade: Correspondence.**

### 3.10 Stilte: delay and the constructed present

Stilte is "the gap between an Eigen and its Echo: the felt weight of what has not yet arrived", and Vertraging, "the time a signal takes through the Medium", is one of the three things that hollow it out (§II.1). Every percept arrives late: signals take tens to hundreds of milliseconds to travel and be processed. The brain partly hides this. A flash shown alongside a moving object is seen *behind* it, an effect Nijhawan (1994) explained as the visual system extrapolating motion to make up for its own delay. A rival account holds that the brain instead revises its percept after the fact (Eagleman & Sejnowski 2000). A review of twenty-five years of that debate finds the evidence converging on extrapolation (Hogendoorn 2020). Either way, the "present" a brain experiences is a reconstruction across its own Stilte. **Grade: Correspondence** (mechanism debated).

### 3.11 Tijd: the passage of time is not a duration

§II.1 gives each Zelf "a Tijd of its own", and the Lexicon gives that Tijd its pace: "How fast that Zelf passes through its own Stilte is its pace, and so how soon it takes in what reaches it, never more than reaches it", while "what a clock measures is clock time, read from outside". Psychology asks two different questions: how fast time is passing for someone now, and how long an interval lasted. Droit-Volet and Wearden (2016) sampled both through daily life, in young and older adults, and found "no significant relation between the judgment of passage of time and the judgments of durations". Different things set them: emotional state and attention to the current activity predicted the felt passage of time, but not judgments of duration. The common belief that time passes faster with age was not borne out; young and older people did not differ. **Grade: Constraint.** The science keeps a felt pace apart from a measured duration, and Tijd belongs with the first.

### 3.12 The Triniteit: a cell that answers, and a network that runs ahead

*Weefsel* §XV reads the brain, taken alone, as an Octaaf of its own: "its God the neuron, which binds to itself first, and its Godin the default network, which came long after it in evolution and comes after it in each life; it produces the mind." Its Spectrum runs "from a neuron that answers what reaches it to a network that runs ahead where nothing does".

- **God: the neuron.** It functions by itself. Single neurons from a rat's hippocampus, each grown alone, were often found to make synapses onto themselves (Bekkers & Stevens 1991).
- **Godin: the default network.** It is a set of regions that quieten when a task begins and are busiest when nothing is asked (Raichle et al. 2001). Rats have one too (Lu et al. 2012), so it may be as old as the ancestor we share with them, and the neuron is far older still. In each life it comes late. Newborns have only a part of it. By one reading it resembles an adult's at two years (Gao et al. 2009), and by another its regions are still only sparsely joined at seven to nine (Fair et al. 2008).
- **What they make: the mind.** Whether a mind runs ahead by means of this network can be tried when surgeons operate on an awake patient. A current at one of its nodes left people with fewer new uses for an everyday object, though not with less original ones. Outside the network it changed nothing (Shofty et al. 2022).

This is the *Weefsel*'s reading. It says where on that Spectrum the network stands, and not what it does: it takes part in many things, and §3.3 shows one of them. How a mind comes of cells at all is open, to science and to the Speelgoed alike. **Grade: Correspondence (measured in part).**

---

## 4. Where the Speelgoed Meets Resistance

**4.1 Trouw from one brain.** *Constraint.* Trouw can only be measured on a pair (§3.2). Single-brain neurochemistry describes one member's side of the bond.

**4.2 Exponential escape versus power-law forgetting.** *Tension, resolved by a known mechanism.* The Wijk's law gives exponential loss for a single bond held at a fixed Marge. Forgetting curves follow power laws. A spread of Marges across memory traces turns one into the other, as averaged exponentials are known to do, and a trace that fades more slowly as it ages bends the curve the same way (§2.5). The Speelgoed's specific reading of the exponent is untested.

**4.3 How Diepte fades (*Formal Structure* §II).** *Resolved* in the current Speelgoed. Its earlier rule, that Diepte falls with speaking, had no neural or behavioural counterpart, and it is gone. Diepte now fades only at the looks a Zelf takes at itself, "the more slowly the greater its Greep" (§II.2): a slow store that time alone does not wear. The Speelgoed checks that against forgetting by interference and against memory declining faster in the least socially integrated (*Formal Structure* §II); this entry adds no test of its own.

**4.4 Gewenning as an accumulator.** *Answered by the Speelgoed.* The delta rule has one accumulator, and the Speelgoed now has two, a quick one and a slow one, neither of them Trouw (§2.2). Gewenning grows at every look by what it takes in and fades at every look its holder takes; Diepte takes only what a look brings beyond the Gewenning, so "a look that comes after a pause adds the most" (§II.2). That is the spacing effect, which the Speelgoed checks itself (*Formal Structure* §II).

---

## 5. Open Problems

1. **Tijd.** Emotion and attention set the felt passage of time (§3.11). Which crossings quicken it and which slow it, and does the Stilte after a Schok take longer to pass through than the Stilte after a Realisatie, as §IV.1 says?
2. **The strength of a Vonk.** A crossing's Energie is the Trouw it joins or leaves (*Formal Structure* §VI), but a Gevoel moves at each part of a Vonk "by what its Waarneming sets for that part, never by its Energie" (*Formal Structure* §VIII), so "a chain of small Vonken is felt as many and one large part as one" (§IX.4). Is a run of small gains felt as more than one large gain of the same total? By the rule of §2.2 it never is: where a gain π comes in n equal parts to one used to h of it, what is felt is `π² / (π + n·h)`, at most what the whole gives. Six experiments found that so for small gains, but large gains gave more when they were split over days (Morewedge et al. 2007). What do the days between them add?
3. **The forgetting exponent.** If §2.5 is right, the exponent of a forgetting curve measures how widely Greep is spread across the memories tested. Sets of memories held with more uniform strength should be forgotten more nearly exponentially.
4. **Synchrony and Trouw.** Does brain-to-brain synchrony build a bond, reflect one, or come from shared attention? Only experiments that manipulate synchrony can tell.
5. **Leven of the Zelf.** Is there any lasting neural marker of a fundamental change in identity?
6. **Start.** No mapping is attempted for the birth of something new from overflow: an idea, a skill, a relationship of its own.
7. **What runs ahead.** The default network is busiest when nothing arrives (§3.12). Is that what a mind is when it is left alone: a reader that goes on reading, with its own Echoes for a world?

---

## 6. Closing

At this Octaaf, the Speelgoed is tested where it was born, and where it is most tempting to cheat. This entry tries not to. It maps each primitive to one mechanism or measurement, never to a region that does many things, and it says where well-known findings have failed to replicate.

What remains is more striking than any map of regions. The Echo is one standard rule for tracking a linear-Gaussian world through noise. Trouw learns in steps, and what a Gevoel feels has the shape of a prediction error: whole when new, ahead of time when foreseen. The Drempel is a criterion in signal-detection decisions and a bound in sequential decisions. Two people coordinating their movements show a real threshold, with flicker before it and a Marge after. A listener's brain carries a delayed and partly anticipatory Echo of the speaker's, down to single words. Hiding what one feels cost both people in laboratory conversations. The grief of some still reaches for what is gone, in the regions that answer reward. And those with stronger bonds live longer, without living forever.

That is the *how*. The *why* is for the Speelgoed to say.

---

## Revision Note

This version replaces the first draft of 1 October 2026, titled "Mapping the PseudoScience Speelgoed onto Neuroscience". That draft had no references. The following were withdrawn or corrected:

- **One region for many primitives.** The default mode network was mapped to five primitives (Eigen, Diepte, Greep, Stilte, Zelf) and the anterior insula to five roles. Each primitive now maps to one computation or measurement.
- **Trouw as oxytocin and dopamine in one brain.** Replaced: Trouw is shared and must be measured on pairs (§3.2). The claims that oxytocin receptors are "critical for pair bonding" and that oxytocin reliably increases trust are withdrawn (Berendzen et al. 2023; Declerck et al. 2020).
- **The Vonk as a dopamine burst.** Corrected: the Vonk is the crossing, and dopamine prediction errors correspond to Gevoel (§2.2).
- **The Vermenigvuldiging inside one brain**, with one region as observer and another as observed. Withdrawn: the observed is the other system.
- **The mirror neuron system as the Echo.** Withdrawn: its role in understanding others is contested in humans (Hickok 2009).
- **Smaller claims withdrawn:**
  - "Closing the eyes suppresses default-mode connectivity" (studies disagree).
  - The anterior insula as "the integrator" of evidence.
  - A "neural signature of identity transformation".
  - Von Economo neurons as "the cellular substrate of the Drempel".
- **"Structurally identical … not merely metaphorical."** Replaced by graded mappings (§0.2). Identities are claimed only for update and decision rules, where the equations match.
- **Non-Speelgoed terms in the summary table.** Removed. The salience network and Von Economo neurons appeared as if they were primitives.

A check of every reference on 1 October 2026 corrected the timing of the insight signal, which preceded the button press rather than awareness (§3.4), and which of two studies found lower rapport (§3.6). It also described the grief studies more precisely (§3.7), credited the motion-extrapolation account to Nijhawan without calling it the first (§3.10), and completed two citations.

Also on 1 October 2026, a study of whole-brain state dynamics in autism and ADHD was added to §2.5 (Watanabe & Watanabe 2023).

On 5 October 2026, Tijd was mapped to the felt passage of time (§3.11). A further check of every reference narrowed the claims on rumination and psilocybin, gave the critical fluctuations their own source, and noted the debate over decision-related activity.

On 17 October 2026 this entry was aligned with the rebuilt Speelgoed; section numbers here are unchanged. Every quotation and section reference now points to the current text (the Van Motor is Stilte's Trek and its Wijk, the Koppel is the Relatie or Duo, Pijn is the wearer's Verlies, Creatie is Start, §VIII.3 is §VIII.5, §VIII.7 is §VIII.13). The landscape of §2.5 is now the Speelgoed's own, an Identity by construction, and the intrinsic timescale maps to the Eigen's timescale rather than to Ontspanning. Trouw now learns at each Vonk, which keeps the delta rule an Identity (§2.2), and the Speelgoed now says how Gewenning grows, which partly answers §4.4. The square law for the strength of a Vonk went with the pitchfork; §5, item 2 now asks how a Gevoel registers a Vonk instead.

On 20 October 2026 this entry was aligned with the Speelgoed of that date, which now comes in four Schriften. Section references follow the new numbering, quotations its wording, and the equations its symbols. Trouw no longer moves toward Gewenning: it adds each Vonk whole and is worn by Stilte's Trek, so the delta rule of §2.2 is now a Correspondence, not an Identity, and the error it needs is read in what a Gevoel feels. The Gevoel no longer moves a Vonk's Trouw onto its cause; it teaches the Brein instead (§2.2). The rule that Diepte "falls with speaking" is gone, which resolves §4.3, and §4.4 is answered by the two paces of Gewenning and Diepte.

On 21 October 2026 the Speelgoed's §VI gained a first section, What a binding holds, so references to its Warmte, Bloei and Doem, Stilte’s Trek and Holding now read §VI.2 to §VI.5.

Later on 21 October 2026 the Speelgoed's §VI.2 came to name the Warmte a living body gives off, so §3.9 quotes that wording.

On 26 October 2026 the Speelgoed's §X came to read Gericht by how far apart a Relatie's Partners stand in their Medium, so §2.1 quotes that wording.

On 2 November 2026 the Speelgoed's chapter numbers came to restart in every Schrift, so references to its later Schriften now name them: the former §XIV to §XXVII are *Formal Structure* §I to §XIV, the Octaaf chapters of the Weefsel read *Weefsel*, and De Berg to War read *Mensen en Parasieten*. Its §3.5 and §5 quote the new wording of Diepte and of what a Gevoel registers.

On 30 November 2026 the neuroscience mappings were checked for causal overreach without adding Speelgoed mechanics. The Echo Identity now states its scalar linear-Gaussian assumptions; dopamine is a scoped reward-prediction-error correspondence rather than a complete account of dopamine; speaker-listener and brain-to-brain coupling are kept correlational and task-specific; the forgetting mixture is written as an asymptotic derivation; and the interoception, grief, suppression, identity and survival claims now state sample, method and heterogeneity limits. Kalman and a 2024 dopamine review were added to the references.

On 26 December 2026 this entry was aligned with the Speelgoed of that date, and reviewed. What a Gevoel feels is now a share, `ν(π) = π / (π + Ẑ + ẑ)`, and its cause is the one whose change carried the Binding far enough to cross, so §2.2 is rewritten. It now also sets the Speelgoed's Voorspelling beside the shift of the dopamine signal from a reward to its cue, and reports the debate over what that signal teaches. §3.1 had given only the weaker of the two correlations in the speaker-listener study; it now gives both, and adds recordings from conversations. The colouring by Diepte (§3.5) has a measurement of its own. §5, item 2 states what the rule for feeling predicts about divided gains, and what has been found. Nine references were added. §3.12 and Open problem 7, which follow the *Weefsel*'s reading of the Brein, came last, with six references of their own.

---

## References

American Psychiatric Association (2022). *Diagnostic and Statistical Manual of Mental Disorders* (5th ed., text revision). Washington, DC: APA. [doi:10.1176/appi.books.9780890425787](https://doi.org/10.1176/appi.books.9780890425787)

Anderson, R. B., & Tweney, R. D. (1997). Artifactual power curves in forgetting. *Memory & Cognition*, 25, 724-730. [doi:10.3758/bf03211315](https://doi.org/10.3758/bf03211315)

Baumgartner, T., Heinrichs, M., Vonlanthen, A., Fischbacher, U., & Fehr, E. (2008). Oxytocin shapes the neural circuitry of trust and trust adaptation in humans. *Neuron*, 58, 639-650. [doi:10.1016/j.neuron.2008.04.009](https://doi.org/10.1016/j.neuron.2008.04.009)

Bekkers, J. M., & Stevens, C. F. (1991). Excitatory and inhibitory autaptic currents in isolated hippocampal neurons maintained in cell culture. *Proceedings of the National Academy of Sciences*, 88(17), 7834-7838. [doi:10.1073/pnas.88.17.7834](https://doi.org/10.1073/pnas.88.17.7834)

Berendzen, K. M., et al. (2023). Oxytocin receptor is not required for social attachment in prairie voles. *Neuron*, 111(6), 787-796.e4. [doi:10.1016/j.neuron.2022.12.011](https://doi.org/10.1016/j.neuron.2022.12.011)

Butler, E. A., Egloff, B., Wilhelm, F. H., Smith, N. C., Erickson, E. A., & Gross, J. J. (2003). The social consequences of expressive suppression. *Emotion*, 3, 48-67. [doi:10.1037/1528-3542.3.1.48](https://doi.org/10.1037/1528-3542.3.1.48)

Carhart-Harris, R. L., et al. (2012). Neural correlates of the psychedelic state as determined by fMRI studies with psilocybin. *Proceedings of the National Academy of Sciences*, 109(6), 2138-2143. [doi:10.1073/pnas.1119598109](https://doi.org/10.1073/pnas.1119598109)

Declerck, C. H., Boone, C., Pauwels, L., Vogt, B., & Fehr, E. (2020). A registered replication study on oxytocin and trust. *Nature Human Behaviour*, 4, 646-655. [doi:10.1038/s41562-020-0878-x](https://doi.org/10.1038/s41562-020-0878-x)

Dikker, S., et al. (2017). Brain-to-brain synchrony tracks real-world dynamic group interactions in the classroom. *Current Biology*, 27(9), 1375-1380. [doi:10.1016/j.cub.2017.04.002](https://doi.org/10.1016/j.cub.2017.04.002)

Droit-Volet, S., & Wearden, J. (2016). Passage of time judgments are not duration judgments: Evidence from a study using experience sampling methodology. *Frontiers in Psychology*, 7, 176. [doi:10.3389/fpsyg.2016.00176](https://doi.org/10.3389/fpsyg.2016.00176)

Eagleman, D. M., & Sejnowski, T. J. (2000). Motion integration and postdiction in visual awareness. *Science*, 287, 2036-2038. [doi:10.1126/science.287.5460.2036](https://doi.org/10.1126/science.287.5460.2036)

Ernst, M. O., & Banks, M. S. (2002). Humans integrate visual and haptic information in a statistically optimal fashion. *Nature*, 415, 429-433. [doi:10.1038/415429a](https://doi.org/10.1038/415429a)

Evstigneev, S. R., O'Connor, M.-F., Wilhelm, F. H., Blum, D., Slavich, G. M., & Seiler, A. (2026). Grief and bereavement: A pre-registered systematic review of neuroimaging studies. *Neuroscience and Biobehavioral Reviews*, 182, 106535. [doi:10.1016/j.neubiorev.2025.106535](https://doi.org/10.1016/j.neubiorev.2025.106535)

Fair, D. A., et al. (2008). The maturing architecture of the brain's default network. *Proceedings of the National Academy of Sciences*, 105(10), 4028-4032. [doi:10.1073/pnas.0800376105](https://doi.org/10.1073/pnas.0800376105)

Fleming, S. M., & Lau, H. C. (2014). How to measure metacognition. *Frontiers in Human Neuroscience*, 8, 443. [doi:10.3389/fnhum.2014.00443](https://doi.org/10.3389/fnhum.2014.00443)

Gao, W., et al. (2009). Evidence on the emergence of the brain's default network from 2-week-old to 2-year-old healthy pediatric subjects. *Proceedings of the National Academy of Sciences*, 106(16), 6790-6795. [doi:10.1073/pnas.0811221106](https://doi.org/10.1073/pnas.0811221106)

Garfinkel, S. N., Seth, A. K., Barrett, A. B., Suzuki, K., & Critchley, H. D. (2015). Knowing your own heart: Distinguishing interoceptive accuracy from interoceptive awareness. *Biological Psychology*, 104, 65-74. [doi:10.1016/j.biopsycho.2014.11.004](https://doi.org/10.1016/j.biopsycho.2014.11.004)

Gershman, S. J., Assad, J. A., Datta, S. R., Linderman, S. W., Sabatini, B. L., Uchida, N., & Wilbrecht, L. (2024). Explaining dopamine through prediction errors and beyond. *Nature Neuroscience*, 27(9), 1645-1655. [doi:10.1038/s41593-024-01705-4](https://doi.org/10.1038/s41593-024-01705-4)

Gold, J. I., & Shadlen, M. N. (2007). The neural basis of decision making. *Annual Review of Neuroscience*, 30, 535-574. [doi:10.1146/annurev.neuro.29.051605.113038](https://doi.org/10.1146/annurev.neuro.29.051605.113038)

Green, D. M., & Swets, J. A. (1966). *Signal Detection Theory and Psychophysics*. New York: Wiley. [Internet Archive (1988 reprint)](https://archive.org/details/signaldetectiont0000gree)

Gündel, H., O'Connor, M.-F., Littrell, L., Fort, C., & Lane, R. D. (2003). Functional neuroanatomy of grief: An fMRI study. *American Journal of Psychiatry*, 160(11), 1946-1953. [doi:10.1176/appi.ajp.160.11.1946](https://doi.org/10.1176/appi.ajp.160.11.1946)

Haken, H., Kelso, J. A. S., & Bunz, H. (1985). A theoretical model of phase transitions in human hand movements. *Biological Cybernetics*, 51, 347-356. [doi:10.1007/bf00336922](https://doi.org/10.1007/bf00336922)

Hamilton, J. P., Furman, D. J., Chang, C., Thomason, M. E., Dennis, E., & Gotlib, I. H. (2011). Default-mode and task-positive network activity in major depressive disorder: Implications for adaptive and maladaptive rumination. *Biological Psychiatry*, 70(4), 327-333. [doi:10.1016/j.biopsych.2011.02.003](https://doi.org/10.1016/j.biopsych.2011.02.003)

Hamilton, J. P., Farmer, M., Fogelman, P., & Gotlib, I. H. (2015). Depressive rumination, the default-mode network, and the dark matter of clinical neuroscience. *Biological Psychiatry*, 78(4), 224-230. [doi:10.1016/j.biopsych.2015.02.020](https://doi.org/10.1016/j.biopsych.2015.02.020)

Hasson, U., Ghazanfar, A. A., Galantucci, B., Garrod, S., & Keysers, C. (2012). Brain-to-brain coupling: A mechanism for creating and sharing a social world. *Trends in Cognitive Sciences*, 16(2), 114-121. [doi:10.1016/j.tics.2011.12.007](https://doi.org/10.1016/j.tics.2011.12.007)

Hickok, G. (2009). Eight problems for the mirror neuron theory of action understanding in monkeys and humans. *Journal of Cognitive Neuroscience*, 21(7), 1229-1243. [doi:10.1162/jocn.2009.21189](https://doi.org/10.1162/jocn.2009.21189)

Hogendoorn, H. (2020). Motion extrapolation in visual processing: Lessons from 25 years of flash-lag debate. *Journal of Neuroscience*, 40(30), 5698-5705. [doi:10.1523/JNEUROSCI.0275-20.2020](https://doi.org/10.1523/JNEUROSCI.0275-20.2020)

Holt-Lunstad, J., Smith, T. B., & Layton, J. B. (2010). Social relationships and mortality risk: A meta-analytic review. *PLoS Medicine*, 7(7), e1000316. [doi:10.1371/journal.pmed.1000316](https://doi.org/10.1371/journal.pmed.1000316)

Jazayeri, M., & Shadlen, M. N. (2010). Temporal context calibrates interval timing. *Nature Neuroscience*, 13(8), 1020-1026. [doi:10.1038/nn.2590](https://doi.org/10.1038/nn.2590)

Jeong, H., et al. (2022). Mesolimbic dopamine release conveys causal associations. *Science*, 378(6626), eabq6740. [doi:10.1126/science.abq6740](https://doi.org/10.1126/science.abq6740)

Jung-Beeman, M., et al. (2004). Neural activity when people solve verbal problems with insight. *PLoS Biology*, 2(4), e97. [doi:10.1371/journal.pbio.0020097](https://doi.org/10.1371/journal.pbio.0020097)

Kalman, R. E. (1960). A new approach to linear filtering and prediction problems. *Journal of Basic Engineering*, 82(1), 35-45. [doi:10.1115/1.3662552](https://doi.org/10.1115/1.3662552)

Katz, L. N., Yates, J. L., Pillow, J. W., & Huk, A. C. (2016). Dissociated functional significance of decision-related activity in the primate dorsal stream. *Nature*, 535(7611), 285-288. [doi:10.1038/nature18617](https://doi.org/10.1038/nature18617)

Kelso, J. A. S. (1984). Phase transitions and critical behavior in human bimanual coordination. *American Journal of Physiology: Regulatory, Integrative and Comparative Physiology*, 246, R1000-R1004. [doi:10.1152/ajpregu.1984.246.6.r1000](https://doi.org/10.1152/ajpregu.1984.246.6.r1000)

Kelso, J. A. S., Scholz, J. P., & Schöner, G. (1986). Nonequilibrium phase transitions in coordinated biological motion: Critical fluctuations. *Physics Letters A*, 118(6), 279-284. [doi:10.1016/0375-9601(86)90359-2](https://doi.org/10.1016/0375-9601%2886%2990359-2)

Klass, D., Silverman, P. R., & Nickman, S. L. (Eds.) (1996). *Continuing Bonds: New Understandings of Grief*. Washington, DC: Taylor & Francis. [2014 reissue: doi:10.4324/9781315800790](https://doi.org/10.4324/9781315800790)

Latimer, K. W., Yates, J. L., Meister, M. L. R., Huk, A. C., & Pillow, J. W. (2015). Single-trial spike trains in parietal cortex reveal discrete steps during decision-making. *Science*, 349(6244), 184-187. [doi:10.1126/science.aaa4056](https://doi.org/10.1126/science.aaa4056)

Lu, H., Zou, Q., Gu, H., Raichle, M. E., Stein, E. A., & Yang, Y. (2012). Rat brains also have a default mode network. *Proceedings of the National Academy of Sciences*, 109(10), 3979-3984. [doi:10.1073/pnas.1200506109](https://doi.org/10.1073/pnas.1200506109)

McClelland, J. L., McNaughton, B. L., & O'Reilly, R. C. (1995). Why there are complementary learning systems in the hippocampus and neocortex: Insights from the successes and failures of connectionist models of learning and memory. *Psychological Review*, 102(3), 419-457. [doi:10.1037/0033-295x.102.3.419](https://doi.org/10.1037/0033-295x.102.3.419)

Moreno-Bote, R., Rinzel, J., & Rubin, N. (2007). Noise-induced alternations in an attractor network model of perceptual bistability. *Journal of Neurophysiology*, 98, 1125-1139. [doi:10.1152/jn.00116.2007](https://doi.org/10.1152/jn.00116.2007)

Morewedge, C. K., Gilbert, D. T., Keysar, B., Berkovits, M. J., & Wilson, T. D. (2007). Mispredicting the hedonic benefits of segregated gains. *Journal of Experimental Psychology: General*, 136(4), 700-709. [doi:10.1037/0096-3445.136.4.700](https://doi.org/10.1037/0096-3445.136.4.700)

Nijhawan, R. (1994). Motion extrapolation in catching. *Nature*, 370, 256-257. [doi:10.1038/370256b0](https://doi.org/10.1038/370256b0)

Northoff, G., Heinzel, A., de Greck, M., Bermpohl, F., Dobrowolny, H., & Panksepp, J. (2006). Self-referential processing in our brain: A meta-analysis of imaging studies on the self. *NeuroImage*, 31, 440-457. [doi:10.1016/j.neuroimage.2005.12.002](https://doi.org/10.1016/j.neuroimage.2005.12.002)

O'Connor, M.-F., Wellisch, D. K., Stanton, A. L., Eisenberger, N. I., Irwin, M. R., & Lieberman, M. D. (2008). Craving love? Enduring grief activates brain's reward center. *NeuroImage*, 42(2), 969-972. [doi:10.1016/j.neuroimage.2008.04.256](https://doi.org/10.1016/j.neuroimage.2008.04.256)

Qian, L., et al. (2025). Prospective contingency explains behavior and dopamine signals during associative learning. *Nature Neuroscience*, 28(6), 1280-1292. [doi:10.1038/s41593-025-01915-4](https://doi.org/10.1038/s41593-025-01915-4)

Raichle, M. E., & Gusnard, D. A. (2002). Appraising the brain's energy budget. *Proceedings of the National Academy of Sciences*, 99(16), 10237-10239. [doi:10.1073/pnas.172399499](https://doi.org/10.1073/pnas.172399499)

Raichle, M. E., MacLeod, A. M., Snyder, A. Z., Powers, W. J., Gusnard, D. A., & Shulman, G. L. (2001). A default mode of brain function. *Proceedings of the National Academy of Sciences*, 98(2), 676-682. [doi:10.1073/pnas.98.2.676](https://doi.org/10.1073/pnas.98.2.676)

Ratcliff, R. (1978). A theory of memory retrieval. *Psychological Review*, 85(2), 59-108. [doi:10.1037/0033-295x.85.2.59](https://doi.org/10.1037/0033-295x.85.2.59)

Rescorla, R. A., & Wagner, A. R. (1972). A theory of Pavlovian conditioning: Variations in the effectiveness of reinforcement and nonreinforcement. In A. H. Black & W. F. Prokasy (Eds.), *Classical Conditioning II: Current Research and Theory* (pp. 64-99). New York: Appleton-Century-Crofts. [Internet Archive](https://archive.org/details/classicalconditi0000unse)

Saxe, R., & Kanwisher, N. (2003). People thinking about thinking people: The role of the temporo-parietal junction in "theory of mind". *NeuroImage*, 19(4), 1835-1842. [doi:10.1016/s1053-8119(03)00230-1](https://doi.org/10.1016/s1053-8119%2803%2900230-1)

Schmidt, R. C., Carello, C., & Turvey, M. T. (1990). Phase transitions and critical fluctuations in the visual coordination of rhythmic movements between people. *Journal of Experimental Psychology: Human Perception and Performance*, 16, 227-247. [doi:10.1037/0096-1523.16.2.227](https://doi.org/10.1037/0096-1523.16.2.227)

Scholz, J. P., Kelso, J. A. S., & Schöner, G. (1987). Nonequilibrium phase transitions in coordinated biological motion: Critical slowing down and switching time. *Physics Letters A*, 123, 390-394. [doi:10.1016/0375-9601(87)90038-7](https://doi.org/10.1016/0375-9601%2887%2990038-7)

Schultz, W., Dayan, P., & Montague, P. R. (1997). A neural substrate of prediction and reward. *Science*, 275, 1593-1599. [doi:10.1126/science.275.5306.1593](https://doi.org/10.1126/science.275.5306.1593)

Seth, A. K. (2013). Interoceptive inference, emotion, and the embodied self. *Trends in Cognitive Sciences*, 17(11), 565-573. [doi:10.1016/j.tics.2013.09.007](https://doi.org/10.1016/j.tics.2013.09.007)

Shofty, B., et al. (2022). The default network is causally linked to creative thinking. *Molecular Psychiatry*, 27(3), 1848-1854. [doi:10.1038/s41380-021-01403-8](https://doi.org/10.1038/s41380-021-01403-8)

Siegel, J. S., et al. (2024). Psilocybin desynchronizes the human brain. *Nature*, 632, 131-138. [doi:10.1038/s41586-024-07624-5](https://doi.org/10.1038/s41586-024-07624-5)

Stephens, G. J., Silbert, L. J., & Hasson, U. (2010). Speaker-listener neural coupling underlies successful communication. *Proceedings of the National Academy of Sciences*, 107(32), 14425-14430. [doi:10.1073/pnas.1008662107](https://doi.org/10.1073/pnas.1008662107)

Stroebe, M., & Schut, H. (1999). The dual process model of coping with bereavement: Rationale and description. *Death Studies*, 23(3), 197-224. [doi:10.1080/074811899201046](https://doi.org/10.1080/074811899201046)

Wang, F., et al. (2023). A systematic review and meta-analysis of 90 cohort studies of social isolation, loneliness and mortality. *Nature Human Behaviour*, 7(8), 1307-1319. [doi:10.1038/s41562-023-01617-6](https://doi.org/10.1038/s41562-023-01617-6)

Watanabe, D., & Watanabe, T. (2023). Distinct frontoparietal brain dynamics underlying the co-occurrence of autism and ADHD. *eNeuro*, 10(7), ENEURO.0146-23.2023. [doi:10.1523/ENEURO.0146-23.2023](https://doi.org/10.1523/ENEURO.0146-23.2023)

Wixted, J. T., & Ebbesen, E. B. (1991). On the form of forgetting. *Psychological Science*, 2(6), 409-415. [doi:10.1111/j.1467-9280.1991.tb00175.x](https://doi.org/10.1111/j.1467-9280.1991.tb00175.x)

Wixted, J. T., & Ebbesen, E. B. (1997). Genuine power curves in forgetting: A quantitative analysis of individual subject forgetting functions. *Memory & Cognition*, 25, 731-739. [doi:10.3758/bf03211316](https://doi.org/10.3758/bf03211316)

World Health Organization (2019). *International Classification of Diseases, 11th Revision (ICD-11)*. Geneva: WHO. [icd.who.int](https://icd.who.int/)

Yan, C.-G., et al. (2019). Reduced default mode network functional connectivity in patients with recurrent major depressive disorder. *Proceedings of the National Academy of Sciences*, 116(18), 9078-9083. [doi:10.1073/pnas.1900390116](https://doi.org/10.1073/pnas.1900390116)

Young, L. J., & Wang, Z. (2004). The neurobiology of pair bonding. *Nature Neuroscience*, 7(10), 1048-1054. [doi:10.1038/nn1327](https://doi.org/10.1038/nn1327)

Zada, Z., et al. (2024). A shared model-based linguistic space for transmitting our thoughts from brain to brain in natural conversations. *Neuron*, 112(18), 3211-3222.e5. [doi:10.1016/j.neuron.2024.06.025](https://doi.org/10.1016/j.neuron.2024.06.025)

Zamariola, G., Maurage, P., Luminet, O., & Corneille, O. (2018). Interoceptive accuracy scores from the heartbeat counting task are problematic: Evidence from simple bivariate correlations. *Biological Psychology*, 137, 12-17. [doi:10.1016/j.biopsycho.2018.06.006](https://doi.org/10.1016/j.biopsycho.2018.06.006)

---

Zhou, H.-X., et al. (2020). Rumination and the default mode network: Meta-analysis of brain imaging studies and implications for depression. *NeuroImage*, 206, 116287. [doi:10.1016/j.neuroimage.2019.116287](https://doi.org/10.1016/j.neuroimage.2019.116287)
