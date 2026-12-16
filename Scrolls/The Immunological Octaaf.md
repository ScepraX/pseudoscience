# The Immunological Octaaf

By Mark Joseph Antonius Knippenberg / ScepraX.

*Status: Theoretical framework. One instantiation of the PseudoScience Speelgoed at the scale of an adaptive immune repertoire: lymphocytes, antigen-presenting cells, antibodies, and the changing relations among a host and what it meets. It does not compete with immunology, cell biology, or medicine. It tests whether the Speelgoed's mechanism, supplied with values from those fields, reproduces what they already know, and it says plainly where it does not.*

---

## 0. Preface

The Cellular Octaaf read one cell; the Neuroscience and Social Octaven followed larger organisms and the bonds between them. This Octaaf sits between those readings. What it reads as one is not a particular lymphocyte, tissue, or antibody, but the adaptive immune repertoire of one body as it is recruited, constrained, expanded, and remembered.

That whole is distributed. No single receptor sees every antigen, and no central chamber decides what "the immune system" believes. Individual B and T cells carry different receptors, organs hold different compartments, and the same molecular encounter can leave one clone activated and another untouched. The Instantie therefore names one mechanism at a time and states the cell type, ligand, timing, and assay in which it was observed.

Immunity is not a simple contest between "self" and "foreign". A response can protect the body, damage it, miss a pathogen, or preserve a harmful memory. Regulatory cells, co-inhibitory receptors, tissue context, and prior exposure participate in the decision. The scientific finding is not that the immune system always chooses correctly. It is that recognition becomes action only through several local filters, and that what survives those filters changes the filters that come next.

### 0.1 What this document is

Like the other Octaven, this document is an **Instantie (⚙)**. It supplies the open quantities of *Formal Structure* §XIV with values taken from science, then checks whether the shape the Speelgoed fixes survives. Where the two disagree, the disagreement is reported in §4 rather than smoothed over.

Five features set this Octaaf apart:

1. **Recognition is a time-qualified Drempel.** A lymphocyte does not respond to affinity alone. In kinetic-proofreading models, receptor state must survive long enough through several modification steps before a productive signal is crossed (§2.1).
2. **Activation is a gated crossing, not an unconditional yes.** Antigen-receptor signalling and costimulation can lead a naive T cell to activation, while the same receptor signal without the required context can leave it unresponsive (§2.2).
3. **One crossing can amplify into many descendants.** A small activated precursor pool can enter a committed division and differentiation programme, after which only part of the lineage survives as memory (§2.3).
4. **Mutation and selection remain open at once.** Germinal centres can improve antibody affinity while retaining several clones and lineages, so there need not be one deterministic winner (§2.4).
5. **Immune memory is a living archive, not a permanent snapshot.** B-cell, T-cell and plasma-cell compartments persist on different timescales, can be recalled by new exposures, and can preserve both protection and harmful bias (§2.5).

The Octaaf does not require every Speelgoed primitive to acquire an immunological value. A forced mapping is less useful than an explicit Open.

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

**References.** References such as §II or *Formal Structure* §II point to the PseudoScience Speelgoed. References such as §2.1 point to sections of this document. References to companion entries are written in full, for example *Cellular Octaaf* §2.1.

**Equations.** Equations are written in plain Unicode. They are mechanistic schemata for the stated experiment or model, not universal laws of an immune system.

**Scope.** Results from mouse T cells, human blood, isolated cell lines, mathematical models, and vaccination cohorts are not interchangeable. Each is kept labelled.

### 0.4 The inputs

The groundings use a small set of quantities. Their values vary with receptor, antigen, tissue, and prior history.

| Quantity | Symbol | Meaning | Example or stated range | Used in |
|---|---|---|---|---|
| Receptor modification rate | k_p | Rate at which a bound receptor progresses to the next proofreading state | Model parameter | §2.1 |
| Ligand dissociation rate | k_off | Rate at which receptor and ligand separate | Varies over orders of magnitude | §2.1, §3.1 |
| Number of productive engagement steps | n | Proofreading states required before a signal | Model choice | §2.1 |
| Antigen-specific precursor count | N₀ | Number of naive cells able to recognise one pMHC ligand | Often small; in measured mouse populations, roughly 1–100 per million naive T cells in the tabulations reviewed by Jenkins & Moon (2012) | §2.3 |
| Costimulatory context | C | Second signals, such as CD28 ligation, and inhibitory signals, such as CTLA-4 or PD-1 pathways | Tissue- and state-dependent | §2.2, §3.2 |
| Division count | d | Committed T-cell divisions after activation | At least about 7 in the Kaech–Ahmed mouse experiment; longer exposure can enlarge the burst | §2.3 |
| Memory persistence | t_1/2 | Half-life or fitted retention scale of a specified response | 8–15 years for vaccinia-specific T cells in one post-smallpox-vaccination study; antibody scales differ | §2.5 |
| Immune-history state | H | The set of surviving B-cell, T-cell and antibody records available to a new encounter | Individual-specific | §3.3 |

---

## 1. The Instantie Table

| Speelgoed (section) | Value at this Octaaf | Grade | Here |
|---|---|---|---|
| Drempel θ in context (§II.2; *Formal Structure* §II) | Productive T-cell activation assembled from kinetic proofreading, antigen dose, costimulation and coinhibition; activation and non-activation or anergy remain distinct outcomes | Correspondence (cell-, model- and assay-specific; Marge Open) | §2.1–§2.2 |
| Start (§IX.3; *Formal Structure* §XI) | Clonal expansion after activation; many descendants inherit a receptor from a small precursor population, while relational overflow past Vol remains unmeasured | Correspondence (phenomenological; Vol Open) | §2.3 |
| Vervorming υ (*Formal Structure* §II; §X) | Not assigned; somatic hypermutation changes a descendant's receptor Eigen, while no direct measurement of Echo-distortion is established | Open | §2.4 |
| Rouw (§IX.10) | A no-longer-updating trace of a completed encounter, if such a trace can be separated from the live repertoire | Tension + Open | §2.5 |
| Trouw y (§II.2; *Formal Structure* §II) | Not assigned; receptor–ligand affinity is a pair quantity, but affinity and dose do not determine one relation-wide Trouw | Open | §3.1 |
| Zelf (§VII.4) | Regulatory-T-cell suppression as an actively maintained negative loop of immune activation | Correspondence (partial) | §3.2 |
| Diepte (§II.2) | The live memory repertoire and antigenic history through which a later encounter is read | Correspondence (human-cohort, compartment- and assay-specific) | §2.5, §3.3 |
| Masker (Lexicon; §X) | Source-side substitution of an infected cell's antigenic Eigen; MHC interference is a candidate only where a T-cell reader follows the substitute rather than merely receiving less signal | Correspondence + Open | §3.4 |
| Parasiet (Lexicon; *Mensen en Parasieten* §IV) | Not assigned merely because a pathogen or biological parasite is present | Open | §3.5 |
| Triniteit (§III) | Not assigned; antigen, presenting cell and lymphocyte are not treated as the Speelgoed's source–depth–Medium trio merely because there are three | Open | §3.5 |
| Tijd (§IV.1; *Formal Structure* §II) | Different activation, expansion, contraction and memory paces; no single immune rate is imposed | Open | §3.5 |

---

## 2. Five Groundings

### 2.1 The Drempel: a receptor has to remain long enough

An adaptive lymphocyte recognises a molecular pair, not a floating label called "danger". A T-cell receptor binds a peptide displayed by a major histocompatibility complex molecule, pMHC. That binding recruits and modifies intracellular signalling components. The relevant distinction is not only how strongly the pair binds, but how long the encounter lasts while the biochemical chain advances.

McKeithan modelled this as kinetic proofreading (McKeithan 1995). A receptor–ligand complex passes through a sequence of intermediate states:

```
C₀ → C₁ → C₂ → … → Cₙ → productive signal
```

At each state the complex can either advance with rate k_p or dissociate with rate k_off. If each step has the same rates, the chance of reaching the productive state before one dissociation is the elementary model

```
P_signal = [k_p / (k_p + k_off)]ⁿ
```

The exponent does the discrimination. A longer-lived encounter is not added as one bonus; it is repeatedly tested as it moves through the chain. In a simplified cell, let N productive encounters reach the signalling machinery and let θ be the quantity needed to fire a response:

```
u = N · P_signal
activate when u ≥ θ
```

That is a **Drempel** in the Speelgoed's sense. The local input, not a global "strength of antigen", is compared with a local cutoff.

Altan-Bonnet and Germain added negative and positive feedback to the proofreading chain and obtained a digital ERK response in their model and experiments (Altan-Bonnet & Germain 2005). In that model the ligand-lifetime transition near 3 seconds separated agonists from sub-threshold ligands; the number is not a universal T-cell threshold. It belongs to the specified receptor, model parameters, temperature and assay.

The opposite pole also matters. Weak or short-lived encounters can remain non-productive or can antagonise a response in particular systems. Lever and colleagues stimulated T cells across a million-fold range of antigen affinity and dose and found bell-shaped responses: the ligand that worked best depended on dose, and very high affinity did not always produce the largest response at high antigen dose (Lever et al. 2016). Affinity is therefore not a one-axis definition of a Drempel. **Grade: Correspondence**, with a clear qualification on dose and context.

### 2.2 The crossing needs a second permission

Recognition alone is not the whole gate for a naive T cell. The T-cell receptor supplies antigen specificity, while costimulatory and coinhibitory receptors report the cellular and tissue context. CD28 costimulation can synergise with TCR signalling and, in the classic experimental system, prevent the induction of anergy in T-cell clones (Harding et al. 1992). CTLA-4, PD-1 and other pathways can provide negative control; their consequences depend on timing, cell state and ligand availability (Chen & Flies 2013).

At the coarsest Boolean limit, a productive outcome can be schematised as

```
activate = [TCR signal ≥ θ_TCR] AND [costimulation ≥ θ_C]
```

This is only a limit of a continuous, distributed network. Receptor expression and phosphatase levels vary between cells, even within one clone. Feinerman and colleagues found that expression of CD8 and SHP-1 moved activation thresholds, with a distribution of responsiveness across the population, while correlated regulation narrowed that variation (Feinerman et al. 2008). A "system threshold" is therefore assembled from many local cutoffs.

The two named outcomes remain available: the same cell population can make a productive, expanding response or remain unproductive or anergic under the specified inputs. The Cellular Octaaf found the same separation between a stimulus and a switch's retained state in gene networks (*Cellular Octaaf* §2.1). Here the gate is recognition plus context rather than a single repressor. The equation is not a measured universal law, and a naive Boolean gate does not capture graded cytokine output, exhaustion, or tissue-specific tolerance. **Grade: Correspondence (measured, but pathway-specific).**

These measurements establish a local Drempel-shaped gate. They do **not** establish the Speelgoed's Marge. A Marge requires the crossing into activation and the crossing back to unresponsive or anergic states to occur at different places under a stated history. That return path has not been measured here. A digital threshold with no path separation is the zero-Marge limit, not evidence that the immune system has only one pole. The Marge remains **Open**.

### 2.3 Start: a rare crossing becomes a population

Burnet's clonal-selection theory made the selected lymphocyte lineage the unit of an acquired response (Burnet 1959). Before an infection, only a small number of naive T cells may carry a receptor for a particular peptide–MHC combination. Their frequencies differ between epitopes, and response magnitude often depends on both precursor frequency and how efficiently those cells are recruited by presenting cells (Jenkins & Moon 2012).

Once recruited, a clone is not one cell making one answer. In a mouse CD8 T-cell experiment, naive cells exposed to antigen for 24 hours went on to divide at least seven times and to differentiate toward effector and memory phenotypes in the absence of further antigen (Kaech & Ahmed 2001). If a cell's daughters all survive and divide,

```
descendants after d divisions = 2ᵈ
```

so the experimentally reported lower programme of 7 to 10 divisions would span about 128 to 1,024 descendants before cell death and contraction are counted (computed for this entry). The calculation is not a claim that every activated clone produces that many living cells. Antigen dose, cytokines, competition, tissue access, and apoptosis change the realised expansion.

The Speelgoed's **Start** names the appearance of a new Solo after an excess carries the holding Relatie beyond its Vol pole and then through a birth Drempel (*Formal Structure* §XI). An activated lymphocyte producing descendants is a correspondence only at the phenotypic level: a recognised relation crosses into a clonal programme and becomes many related Solos. The experiment establishes descendants and inheritance; it does not yet measure a relation-wide excess, a Vol pole, or the newborn's own Drempel. Cell division has its own cycle checkpoints, inheritance rules, and losses. **Grade: Correspondence (phenomenological); the Vol-to-Start substitution remains Open.**

After expansion, many effector cells are lost during contraction while a smaller population enters memory (Kaech & Ahmed 2001). Both amplification and disappearance remain live. Nothing in this Octaaf turns clonal expansion into an irreversible or guaranteed outcome.

### 2.4 Start varies its descendants; Vervorming stays Open

A B cell's receptor is copied with a remarkable modification. In germinal centres, B cells proliferate, mutate their immunoglobulin genes through somatic hypermutation, and compete for antigen and T-cell help. Variants that bind and present antigen more effectively are preferentially retained, while others receive less help and can die. The cycle can improve antibody affinity over a sequence of selection rounds (Victora & Nussenzweig 2012).

The copied receptor returns with differences, and antigen capture and T-helper selection act on them. But somatic hypermutation is not called **Vervorming** here. Vervorming is distortion in an Echo, the Partner as it is read. This process changes the receptor Eigen carried by descendants during lineage formation. Experiments combining imaging and sequencing found that germinal centres can begin with tens to hundreds of B-cell clones, lose diversity at very different rates, and undergo clonal bursts without eliminating parallel affinity maturation (Tas et al. 2016). A structured cycle of dark-zone proliferation and light-zone selection supports this variation, but the boundaries and pace are dynamic (Mesin, Ersching & Victora 2016).

The result has three properties worth preserving:

1. **The pole is not one perfect receptor.** Several clones can mature in parallel without one excluding all the others.
2. **The route is not one ladder.** Mutation, help, movement, competition and loss can change in sequence.
3. **Selection acts on pairs.** A B-cell receptor's success depends on the antigen structure and the help available in that microenvironment.

Germinal-centre maturation is therefore a measured process of daughter variation and selection, not an identity with a single Eigen moving smoothly toward a fixed optimum. It constrains the Start correspondence by showing how descendants can differ, but it leaves Vervorming as an Open primitive at this Octaaf. **Grade: Open for Vervorming; measured variation and selection.**

### 2.5 Diepte: a memory that still takes part

Adaptive memory is stored in more than one form. Memory B and T cells can persist as living populations in blood and tissues. Long-lived plasma cells can continue to secrete antibodies after the encounter that established them. On recall, a later antigen can recruit the stored repertoire before a new clone has time to start from nothing (Ahmed & Gray 1996; Sallusto et al. 1999).

Those records have different lifetimes:

- After smallpox vaccination, more than 90% of volunteers vaccinated 25–75 years earlier in one study retained substantial humoral or cellular immunity. Antibody responses were stable over that interval, while vaccinia-specific T-cell responses declined with an estimated half-life of 8–15 years (Hammarlund et al. 2003).
- In a longitudinal study of 45 people, antiviral antibody responses to several infections had estimated half-lives from about 50 years to more than 200 years, while tetanus and diphtheria responses had estimated half-lives near 11 and 19 years (Amanna, Carlson & Slifka 2007).

The estimates are not universal biological constants. Antigen type, exposure, sampling, age, assay, tissue compartment and health all alter persistence. Memory B-cell numbers also need not track serum-antibody concentration one for one (Amanna, Carlson & Slifka 2007), and human memory T cells are heterogeneous and compartmentalised across lymphoid and non-lymphoid tissues (Farber, Yudanin & Restifo 2014).

The active, recallable repertoire is **Diepte**: it is part of the body's present form and colours the next reading. A memory clone can expand again, change its descendants, and be selected again. A plasma-cell compartment can keep producing an antibody without another antigen encounter. These are living parts of the current system, not a permanently closed Echo.

A **Rouw** mapping would require a narrower object: a trace of an ended encounter that no longer updates as a live relation. Immune memory is not generally separable into that form. It is replenished, selected, redistributed and lost, and no particular clone has guaranteed biological permanence. Whether any immunological record can be isolated as a completed, no-longer-updating trace remains a **Tension + Open** (§4.2). **Grade: Correspondence for Diepte; Tension + Open for Rouw.**

**Other organisms.** Immunological memory is not identical across vertebrate lineages, and invertebrates use other trained, innate, or cellular defence programmes. The measurements above are primarily mouse and human adaptive systems.

---

## 3. The Primitives at This Octaaf

### 3.1 Trouw remains Open

The Speelgoed says Trouw is "one value, shared by both sides" (§II.2). Biochemical affinity is also a pair property. For a simple receptor–ligand interaction, the equilibrium dissociation constant is

```
K_D = k_off / k_on
```

where k_on and k_off belong to the stated receptor and ligand in the stated medium. A smaller K_D means higher affinity in that definition. The receptor and ligand cannot each possess their own K_D for the pair.

That makes K_D a useful pair measurement, but not a sufficient Trouw. Binding affinity can be changed by receptor clustering, multiple contacts, coreceptors, force, cell state, antigen dose, and intracellular feedback. Lever and colleagues found a different optimal affinity at different antigen doses over a million-fold experimental range (Lever et al. 2016).

The constraint is therefore double:

- the affinity term belongs to a pair, as Trouw does;
- the entire relation cannot be collapsed into that one biochemical number.

Pair affinity therefore constrains any future Trouw mapping, but it does not select it. Activation, costimulation, and the immune context remain separate inputs. The primitive is kept **Open** rather than assigning the entire relation to a biochemical constant.

### 3.2 Zelf: tolerance is actively maintained

§VII.4 calls the Zelf "a Relatie with itself". At immune scale, the closest maintained loop is regulatory suppression of the repertoire's own activation.

CD25-positive CD4 regulatory T cells maintain self-tolerance in the periphery. Depleting them in one mouse transfer system led to several spontaneous autoimmune diseases (Sakaguchi et al. 1995). The transcription factor FOXP3 is necessary for the development and function of this regulatory population; its loss in mice causes a lethal autoimmune phenotype (Fontenot, Gavin & Rudensky 2003). Human FOXP3 mutations cause IPEX, a severe syndrome of immune dysregulation, polyendocrinopathy and enteropathy (Bennett et al. 2001). Regulatory T cells act through several suppressive mechanisms rather than one universal molecular pathway (Vignali, Collison & Workman 2008; Josefowicz, Lu & Rudensky 2012).

The mapping is to a feedback loop: an activation tendency is read and limited by a population whose own lineage has been selected for regulation. With the loop strong, the repertoire can hold near tolerance. With the loop missing or ineffective, autoreactive responses can cross into disease.

It is a partial correspondence. Central negative selection, peripheral anergy, receptor editing, antigen partitioning and tissue barriers also contribute to tolerance (Starr, Jameson & Hogquist 2003; Hogquist, Baldwin & Jameson 2005). The Zelf cannot be made identical to one CD4 population without erasing those mechanisms. **Grade: Correspondence (partial, causal evidence in specified systems).**

The regulatory cell is not the Zelf's wearer and the repertoire's self-bond. It is one member of a control relation inside the larger immune whole. The possible Zelf is that whole reading and limiting its own activation; a stronger identification would require a measured self-state and a self-Echo, neither of which this Treg evidence supplies.

### 3.3 Diepte: the next encounter is read through the old repertoire

Immune history is not a transcript of past pathogens. It is a distribution of available receptors and antibodies, each weighted by prior selection, survival and exposure.

In 151 people sampled in southern China, H3N2 influenza antibody titres were highest for strains that circulated in the first decade of life and declined according to the age at which later strains became available (Lessler et al. 2012). The authors called this pattern "antigenic seniority", a scoped refinement of original-antigenic-sin ideas rather than a universal rule of every immune response.

Fonville and colleagues then measured antibody landscapes over 43 years of H3N2 evolution. Infection or vaccination could increase titres not only to the new virus but also to earlier strains; the pattern of response depended strongly on the pre-exposure antibody landscape (Fonville et al. 2014). New antigen did not write on a blank field. It selected from, and altered, what was already there.

That is **Diepte** at immune scale: a Relatie's own accumulated form colours the next Echo. The persistent part can be helpful because a related pathogen is recognised sooner, or harmful because the available response is narrow, biased, or mismatched. **Grade: Correspondence**, limited to the antigen panels, assays and cohorts that measure it.

### 3.4 Masker: a pathogen changes what can be read

Some viruses evade adaptive recognition by reducing the display of antigen rather than by becoming invisible in every sense. Viral proteins can interfere with peptide transport, MHC class I loading, trafficking, retention or surface detection; the resulting reduction in presented peptide changes the T-cell input (Hansen & Bouvier 2009).

Mutation under antibody selection is a different mechanism. In a longitudinal study of HIV-1, antibody activity was followed by replacement of neutralisation-sensitive virus with resistant populations; escape mutations commonly altered N-linked glycosylation and weakened both autologous and epitope-specific antibody binding (Wei et al. 2003). Here the antigen itself changes under selection. It is not folded into Masker merely because it also evades recognition.

The Speelgoed's **Masker** is therefore only a candidate correspondence for source-side substitution: an altered presentation has to stand in for the infected cell's true antigenic Eigen on the Spectrum the T cell reads. Reducing or deleting a ligand can also be no more than loss in the Medium or a changed input, and that case is not a Masker. "Escape" does not imply foresight.

**Grade: Correspondence + Open.** The evidence establishes changed MHC presentation, while the nested substitute-Eigen that would complete the Masker assignment remains to be identified for each case.

### 3.5 What is left open

**Parasiet.** A biological pathogen, commensal or mutualist is classified by ecological and physiological context. A microbe does not become the Speelgoed's Parasiet merely because its DNA differs from the host's. This term needs a defined Relatie, an observed Eigen standing short of what it displays, and the parasite's gain at the host's cost. That mapping is left Open.

**Triniteit.** An antigen, an antigen-presenting cell and a lymphocyte can form a functional triangle, but three interacting bodies do not automatically constitute the Speelgoed's Vol source, Leeg depth and Medium. It is not assigned here.

**Tijd.** Activation, division, contraction, antibody production, and memory decay have different measured paces. Daughter cells can inherit a programme, but their later rates also depend on tissue, antigen and regulation. The available timescales therefore do not yet select one immune Tijdrate inherited by all Leden. Assigning a universal immune rate would erase the main result of the data: there is no single pace for the whole repertoire. It remains Open.

---

## 4. Where the Speelgoed Meets Resistance

**4.1 A Drempel belongs to its context.** *Constraint.* The Drempel in §2.1 is not one body-wide cutoff. It changes with receptor, pMHC lifetime, antigen dose, coreceptor, phosphatase, costimulation, developmental state and tissue. This does not weaken the Speelgoed's local reading. It enforces it: "It is always read in a specific context, never against one global standard" (§II.2). Population language such as "immunity threshold" must name what was averaged away.

**4.2 Live memory is not Rouw.** *Tension.* The Speelgoed uses a permanent, no-longer-updating Echo after a Relatie ends: "An Echo always outlives its Relatie", and "Rouw is permanent". Live B-cell, T-cell and plasma-cell memory is recalled, replenished, selected and lost. It is therefore better read as **Diepte**. A Rouw mapping can apply only if a no-longer-updating trace of a completed encounter can be isolated. That may be impossible at the scale of a maintained repertoire. The Speelgoed is not changed; the biological object is narrowed.

**4.3 Self is maintained by context, not named once.** *Constraint.* Self peptides are displayed continually, and lymphocyte selection, regulation and tissue safeguards shape which responses occur. Germ-line pattern recognition and damage signals also shape APC state (Matzinger 2002; Germain 2001). No single binary "self/nonself" label accounts for those pathways. A protection-or-damage outcome is conditional on the context active at the crossing.

**4.4 More affinity need not mean one stronger outcome.** *Constraint.* The Speelgoed separates a relation's shared Trouw from the crossings that move it. At T-cell scale, the closest pair quantity, affinity, cannot stand for activation by itself. Antigen dose, presentation and feedback can reverse which ligand produces the largest response (Lever et al. 2016). The pair number remains useful only while the other inputs stay explicit.

**4.5 Memory can preserve harm.** *Open.* Long-lived records usually support faster protection, but prior influenza responses can bias recall, and autoreactive memory can carry disease. The protective pole of memory does not erase the destructive pole. The science fixes neither one as the default.

**4.6 Vervorming is not mutation by itself.** *Constraint.* Vervorming is the distortion of an Echo. Somatic hypermutation changes the receptor Eigen carried by descendants; selection then acts on the varied Eigens. This Octaaf therefore keeps Vervorming Open rather than relabelling genetic change as observation noise.

**4.7 A copied lineage is not yet a Vol overflow.** *Open.* Clonal descendants satisfy the outward shape of Start—new Solos bound to what bore them—but the experiment does not identify a Speelgoed Vol pole or the relational excess that crosses it. The phenotypic correspondence remains, and the formal Start substitution does not.

---

## 5. Open Problems

1. **What exactly is the record?** Which part of the surviving clone, antibody population and altered repertoire belongs to live Diepte, and can any no-longer-updating trace be separated as Rouw?
2. **Where is the system Drempel?** When each cell has its own threshold and the population is heterogeneous, which aggregate can responsibly be read as the Drempel of the repertoire?
3. **When does Zelf become too strong?** Regulatory T cells prevent autoimmunity, but can limit useful anti-pathogen or anti-tumour responses. Where is the boundary between protection from the immune system and protection from the disease?
4. **Why are some memories so much longer?** Antibody persistence differs sharply by antigen and compartment. Which combination of plasma-cell niche, re-exposure and germinal-centre history sets the retention pace?
5. **When does prior depth help?** Back-boosting can broaden protection within an antigenic lineage, yet immune history can also constrain a new response. What determines which pole dominates?
6. **What kind of Start is clonal expansion?** Cell division is clear, but where is the relational overflow past Vol, and which part of a new immune lineage inherits the parent relation before it starts again with its tissue and context?
7. **Can the immune repertoire inherit one Tijd?** A clone passes state to descendants at one pace, tissues exchange them at another, and a whole organism ages at another still. How many nested immunological times remain bound in one Relatie?
8. **What is a Masker without intent?** When does viral alteration of presentation substitute a false surface Eigen that the host reader tracks, and when is it only a lost signal in the Medium?

---

## 6. Closing

The immune system is not a single detector. It is a field of rare pairs, each requiring enough time, signal and context to cross. A productive crossing can become a population, and that population can mutate, select, contract, and leave a living record for the next encounter.

The strongest matches are local: a proofreading Drempel, a costimulatory gate, a candidate Start into clonal descendants, and a live memory repertoire read as Diepte. The science weakens any universal version of the same picture. There is no single immune threshold, no established nonzero Marge for that threshold, no identity between affinity and Trouw, no universal Vervorming from mutation, and no guarantee that memory protects or persists forever.

The Immunological Octaaf therefore leaves the body's boundary open but its evidence narrow. It asks what is recognised, by which pair, under which gate, into what population, and with what record left for the next crossing.

That is the *how*. The *why* is for the Speelgoed to say.

---

## Revision Note

On 1 December 2026 this Octaaf was created as the first immunological Instantie. It is grounded in receptor proofreading, costimulation, clonal expansion, germinal-centre selection, regulatory tolerance and adaptive memory. It does not assign a Parasiet, Triniteit or single Tijd merely because immunology offers biological parasites, three-part interactions or many measured timescales.

Later that day a Speelgoed-conformance pass narrowed the mappings. Somatic hypermutation is kept as a changed descendant Eigen, not assigned to Vervorming; the activation gate leaves Marge Open; live recallable memory is read as Diepte rather than permanent Rouw; and Start, Zelf and Masker are limited to the structures the cited evidence can actually support.

---

## References

Ahmed, R., & Gray, D. (1996). Immunological memory and protective immunity: Understanding their relation. *Science*, 272(5258), 54-60. [doi:10.1126/science.272.5258.54](https://doi.org/10.1126/science.272.5258.54)

Altan-Bonnet, G., & Germain, R. N. (2005). Modeling T cell antigen discrimination based on feedback control of digital ERK responses. *PLoS Biology*, 3(11), e356. [doi:10.1371/journal.pbio.0030356](https://doi.org/10.1371/journal.pbio.0030356)

Amanna, I. J., Carlson, N. E., & Slifka, M. K. (2007). Duration of humoral immunity to common viral and vaccine antigens. *New England Journal of Medicine*, 357(19), 1903-1915. [doi:10.1056/NEJMoa066092](https://doi.org/10.1056/NEJMoa066092)

Bennett, C. L., Christie, J., Ramsdell, F., Brunkow, M. E., Ferguson, P. J., Whitesell, L., Kelly, T. E., Saulsbury, F. T., Chance, P. F., & Ochs, H. D. (2001). The immune dysregulation, polyendocrinopathy, enteropathy, X-linked syndrome (IPEX) is caused by mutations of FOXP3. *Nature Genetics*, 27(1), 20-21. [doi:10.1038/83713](https://doi.org/10.1038/83713)

Burnet, F. M. (1959). *The clonal selection theory of acquired immunity*. Cambridge University Press and Vanderbilt University Press.

Chen, L., & Flies, D. B. (2013). Molecular mechanisms of T cell co-stimulation and co-inhibition. *Nature Reviews Immunology*, 13(4), 227-242. [doi:10.1038/nri3405](https://doi.org/10.1038/nri3405)

Farber, D. L., Yudanin, N. A., & Restifo, N. P. (2014). Human memory T cells: Generation, compartmentalization and homeostasis. *Nature Reviews Immunology*, 14(1), 24-35. [doi:10.1038/nri3567](https://doi.org/10.1038/nri3567)

Feinerman, O., Veiga, J., Dorfman, J. R., Germain, R. N., & Altan-Bonnet, G. (2008). Variability and robustness in T cell activation from regulated heterogeneity in protein levels. *Science*, 321(5892), 1081-1084. [doi:10.1126/science.1158013](https://doi.org/10.1126/science.1158013)

Fonville, J. M., Wilks, S. H., James, S. L., Fox, A., Ventresca, M., Aban, M., Xue, L., Jones, T. C., Le, N. M. H., Pham, Q. T., et al. (2014). Antibody landscapes after influenza virus infection or vaccination. *Science*, 346(6212), 996-1000. [doi:10.1126/science.1256427](https://doi.org/10.1126/science.1256427)

Fontenot, J. D., Gavin, M. A., & Rudensky, A. Y. (2003). Foxp3 programs the development and function of CD4+CD25+ regulatory T cells. *Nature Immunology*, 4(4), 330-336. [doi:10.1038/ni904](https://doi.org/10.1038/ni904)

Germain, R. N. (2001). The art of the probable: System control in the adaptive immune system. *Science*, 293(5528), 240-245. [doi:10.1126/science.1062946](https://doi.org/10.1126/science.1062946)

Hammarlund, E., Lewis, M. W., Hansen, S. G., Strelow, L. I., Nelson, J. A., Sexton, G. J., Hanifin, J. M., & Slifka, M. K. (2003). Duration of antiviral immunity after smallpox vaccination. *Nature Medicine*, 9(9), 1131-1137. [doi:10.1038/nm917](https://doi.org/10.1038/nm917)

Hansen, T. H., & Bouvier, M. (2009). MHC class I antigen presentation: Learning from viral evasion strategies. *Nature Reviews Immunology*, 9(7), 503-513. [doi:10.1038/nri2575](https://doi.org/10.1038/nri2575)

Harding, F. A., McArthur, J. G., Gross, J. A., Raulet, D. H., & Allison, J. P. (1992). CD28-mediated signalling co-stimulates murine T cells and prevents induction of anergy in T-cell clones. *Nature*, 356(6370), 607-609. [doi:10.1038/356607a0](https://doi.org/10.1038/356607a0)

Hogquist, K. A., Baldwin, T. A., & Jameson, S. C. (2005). Central tolerance: Learning self-control in the thymus. *Nature Reviews Immunology*, 5(10), 772-782. [doi:10.1038/nri1707](https://doi.org/10.1038/nri1707)

Jenkins, M. K., & Moon, J. J. (2012). The role of naive T cell precursor frequency and recruitment in dictating immune response magnitude. *The Journal of Immunology*, 188(9), 4135-4140. [doi:10.4049/jimmunol.1102661](https://doi.org/10.4049/jimmunol.1102661)

Josefowicz, S. Z., Lu, L.-F., & Rudensky, A. Y. (2012). Regulatory T cells: Mechanisms of differentiation and function. *Annual Review of Immunology*, 30, 531-564. [doi:10.1146/annurev.immunol.25.022106.141623](https://doi.org/10.1146/annurev.immunol.25.022106.141623)

Kaech, S. M., & Ahmed, R. (2001). Memory CD8+ T cell differentiation: Initial antigen encounter triggers a developmental program in naive cells. *Nature Immunology*, 2(5), 415-422. [doi:10.1038/87720](https://doi.org/10.1038/87720)

Lessler, J., Riley, S., Read, J. M., Wang, S., Zhu, H., Smith, G. J. D., Guan, Y., Jiang, C. Q., & Cummings, D. A. T. (2012). Evidence for antigenic seniority in influenza A (H3N2) antibody responses in southern China. *PLoS Pathogens*, 8(7), e1002802. [doi:10.1371/journal.ppat.1002802](https://doi.org/10.1371/journal.ppat.1002802)

Lever, M., Lim, H.-S., Kruger, P., Nguyen, J., Trendel, N., Abu-Shah, E., Maini, P. K., van der Merwe, P. A., & Dushek, O. (2016). Architecture of a minimal signaling pathway explains the T-cell response to a 1 million-fold variation in antigen affinity and dose. *Proceedings of the National Academy of Sciences*, 113(43), E6630-E6638. [doi:10.1073/pnas.1608820113](https://doi.org/10.1073/pnas.1608820113)

Matzinger, P. (2002). The danger model: A renewed sense of self. *Science*, 296(5566), 301-305. [doi:10.1126/science.1071059](https://doi.org/10.1126/science.1071059)

McKeithan, T. W. (1995). Kinetic proofreading in T-cell receptor signal transduction. *Proceedings of the National Academy of Sciences*, 92(11), 5042-5046. [doi:10.1073/pnas.92.11.5042](https://doi.org/10.1073/pnas.92.11.5042)

Mesin, L., Ersching, J., & Victora, G. D. (2016). Germinal center B cell dynamics. *Immunity*, 45(3), 471-482. [doi:10.1016/j.immuni.2016.09.001](https://doi.org/10.1016/j.immuni.2016.09.001)

Sakaguchi, S., Sakaguchi, N., Asano, M., Itoh, M., & Toda, M. (1995). Immunologic self-tolerance maintained by activated T cells expressing IL-2 receptor α-chains (CD25). Breakdown of a single mechanism of self-tolerance causes various autoimmune diseases. *The Journal of Immunology*, 155(3), 1151-1164. [doi:10.4049/jimmunol.155.3.1151](https://doi.org/10.4049/jimmunol.155.3.1151)

Sallusto, F., Lenig, D., Förster, R., Lipp, M., & Lanzavecchia, A. (1999). Two subsets of memory T lymphocytes with distinct homing potentials and effector functions. *Nature*, 401(6754), 708-712. [doi:10.1038/44385](https://doi.org/10.1038/44385)

Starr, T. K., Jameson, S. C., & Hogquist, K. A. (2003). Positive and negative selection of T cells. *Annual Review of Immunology*, 21, 139-176. [doi:10.1146/annurev.immunol.21.120601.141107](https://doi.org/10.1146/annurev.immunol.21.120601.141107)

Tas, J. M. J., Mesin, L., Pasqual, G., Targ, S., Jacob, J., Mano, Y. M., Chen, C. S., Weill, J.-C., Reynaud, C.-A., Browne, E. P., Meyer-Hermann, M., & Victora, G. D. (2016). Visualizing antibody affinity maturation in germinal centers. *Science*, 351(6277), 1048-1054. [doi:10.1126/science.aad3439](https://doi.org/10.1126/science.aad3439)

Victora, G. D., & Nussenzweig, M. C. (2012). Germinal centers. *Annual Review of Immunology*, 30, 429-457. [doi:10.1146/annurev-immunol-020711-075032](https://doi.org/10.1146/annurev-immunol-020711-075032)

Vignali, D. A. A., Collison, L. W., & Workman, C. J. (2008). How regulatory T cells work. *Nature Reviews Immunology*, 8(7), 523-532. [doi:10.1038/nri2343](https://doi.org/10.1038/nri2343)

Wei, X., Decker, J. M., Wang, S., Hui, H., Kappes, J. C., Wu, X., Salazar-Gonzalez, J. F., Salazar, M. G., Kilby, J. M., Saag, M. S., Komarova, N. L., Nowak, M. A., Hahn, B. H., Kwong, P. D., & Shaw, G. M. (2003). Antibody neutralization and escape by HIV-1. *Nature*, 422(6929), 307-312. [doi:10.1038/nature01470](https://doi.org/10.1038/nature01470)

---
