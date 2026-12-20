# The Social Octaaf

By Mark Joseph Antonius Knippenberg / ScepraX.

*Status: Theoretical framework. One instantiation of the PseudoScience Speelgoed at the scale of people and the bonds between them, from a single friendship to a whole society. It does not compete with sociology, social psychology, network science or economics. It tests whether the Speelgoed's mechanism, supplied with values from those fields, reproduces what they already know, and it says plainly where it does not.*

---

## 0. Preface

The Speelgoed was built to describe relationships, and this is where relationships are the whole subject. The neuroscience Octaaf followed the bond inside one brain and between two (*Neuroscience Octaaf* §2; §3.1–3.2). This Octaaf starts where many bonds meet: friendships and enmities, crowds, conventions, and societies that remember what happened to them.

One warning comes first. Of all the Octaven, this one rests on the evidence that is hardest to make firm. People can rarely be put through controlled experiments at the scale of a society, and some famous social findings have not survived replication. Every finding below says how it was measured and how firm it is.

### 0.1 What this document is

Like the other Octaven, this document is an **Instantie (⚙)**. It supplies the open quantities of *Formal Structure* §XIV with values taken from science, then checks whether the shape the Speelgoed fixes survives. Where the two disagree, the disagreement is reported in §4 rather than smoothed over.

Six features set this Octaaf apart:

1. **A group's landscape is made of its bonds.** Friendly and hostile bonds define a landscape whose lowest states split a group into camps, and whose shallower dips can hold it in strain (§2.1). With signs alone, that landscape is a symmetric limit of the one *Formal Structure* §VI describes; each member's own Leeg breaks the mirror.
2. **Every member has a Drempel of its own,** and the exact distribution of those Drempels, down to a single gap in it, decides what a crowd does. The average does not (§2.2).
3. **An established mode resists until a critical mass moves it** (§2.3). The way in and the way out are not the same.
4. **Masks hide how close each member stands to its Drempel,** so a society can look settled until the moment it is not (§3.3).
5. **Rouw can be read against historical associations that persist for centuries** (§3.4).
6. **The layers of a life often grow by threes** (§3.5), a descriptive series the Speelgoed cites for its own nesting.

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

**References.** References such as §II or *Formal Structure* §II point to the PseudoScience Speelgoed. References such as §2.1 point to sections of this document. References to companion entries are written in full, for example *Neuroscience Octaaf* §3.2.

**Numbers.** Where a number was computed for this entry rather than taken from a source, the text says so.

---

## 1. The Instantie Table

| Speelgoed (section) | Value at this Octaaf | Grade | Here |
|---|---|---|---|
| Signed Trouw and the whole it builds (§II.2; *Formal Structure* §VI) | Structural balance: a landscape of friendly and hostile bonds; the data favour a weak form of the theory | Correspondence (measured, partial) | §2.1 |
| Drempel θ, one per member (§II.2) | Threshold models of collective behaviour; behaviour spread by reinforcement from several contacts | Correspondence (measured) | §2.2 |
| Marge η (*Formal Structure* §VI; Lexicon) | A tipping region in threshold and convention models; a committed minority near 25% worked in one experiment, not a universal constant | Correspondence (measured, setting-specific) | §2.3 |
| Persistence paid for by traffic; Stilte's Trek (§III; §VI.5) | In one small transition sample, friendships faded more than family ties without contact | Correspondence (measured, sample-limited) | §2.4 |
| Greep (§II.2); the looks a Lid shares (§VIII.5); the Maxim | A persistent call-contact shape in a small life-transition sample (the "social signature") | Correspondence (measured, sample-limited) | §2.5 |
| Eigen and Echo on each side of a Relatie (§II.2; §IX; §X) | Unreciprocated friendship and misjudged reciprocity | Correspondence (measured) | §3.1 |
| Trouw of low weight (§II.2; *Formal Structure* §II) | The strength of weak ties, causally tested through one platform's recommendation experiments | Open | §3.2 |
| Masker and the wearer's Verlies (§X; *Formal Structure* §X) | Pluralistic ignorance; preference falsification | Correspondence | §3.3 |
| Rouw (§IX.10) | Historical distrust and persecution associations that may persist for centuries | Correspondence (observational and disputed) | §3.4 |
| Counts and nesting (§VIII) | Descriptive social layers growing by about three; the disputed number 150 is not a bound | Correspondence (loose) + Open | §3.5 |
| Triniteit (§III) | Not assigned | Open | §3.6 |
| Tijd (§II.1; §IV.1) | The felt passage of time; it slowed when social contact was unsatisfying | Correspondence (measured; correlational surveys) | §3.7 |

---

## 2. Five Groundings

### 2.1 A landscape made of bonds: structural balance

**The mechanism.** In 1946 Heider proposed that some combinations of relationships among three are stable and others create strain (Heider 1946). Three friends are at ease. So are two friends who share an enemy: the enemy of my enemy is my friend. But a person whose two friends dislike each other is pulled apart. Write each bond as +1 for friendly and −1 for hostile. In Heider's original, strong form, a triad is balanced when the product of its three signs is positive. That also counts three mutual enemies as strained, since any two of them would gain by joining against the third.

Cartwright and Harary carried the idea from triads to whole groups. When every member has a bond with every other and every triad is balanced, the group splits into at most two camps, friendly within each camp and hostile between them (Cartwright & Harary 1956). Marvel, Strogatz and Kleinberg then gave this "balance" an energy landscape: the energy of a group falls as more of its triads are balanced (Marvel, Strogatz & Kleinberg 2009). A calculation for this entry, on a complete group of six, gives the same minimum normalised energy (−1) for "everyone is friends" and for "two hostile camps of three", and a higher energy (−0.6) for a friendly group with one hostile pair inside it. Their constrained numerical dynamics found a landscape with local minima, so a specific process can stop in a state that is not fully balanced. Under Antal, Krapivsky and Redner's particular local-triad dynamics, a finite complete graph instead reaches a balanced absorbing state; that convergence belongs to the stated update rule, not to all real social networks (Antal, Krapivsky & Redner 2005).

**The evidence.** One of the first large-scale tests used a multiplayer online game. In one of its game universes, 18,819 players had their friendships, enmities, trades, messages, attacks and punishments on record; the game as a whole had about 300,000 players (Szell, Lambiotte & Thurner 2010). The result supports a weaker form of balance, not the strong two-camp theorem wholesale. Triads in which the friend of a friend is an enemy were strongly avoided, but triads of three mutual enemies were only mildly under-represented, and over time their share did not differ significantly from chance. That fits the *weak* formulation of balance, in which three mutual enemies are no strain, so a group can hold more than two hostile camps. In other directed, signed networks, structural balance captured selected patterns but not the ordering of directed links; a status interpretation—positive directed links toward someone viewed as higher—fit better there (Leskovec, Huttenlocher & Kleinberg 2010; §4.1). The data are large, but they come from one game platform and three web networks rather than all forms of social relation.

**The mapping.** Trouw has a sign: "Positive Trouw pulls an Eigen towards Naar wherever its Echo reads the Partner across; negative Trouw pushes it away" (§II.2). In these models the bonds themselves change, flipping sign to relieve strain. In the Speelgoed, Trouw changes too, at the Relatie's own Vonken (*Formal Structure* §II), and "enough Verliezen turn a bond into an enmity, as enough Winsten turn an enmity into a bond" (§II.2). Held still for a moment, the signs shape a landscape for the members: which camp each one stands in, and how much strain is left.

Built from signs alone, that landscape has mirror-image camps: swapping them changes nothing. In the landscape of *Formal Structure* §VI that is a limit, reached only where every member's Leeg is tuned so that the depths align, for "Its Leeg tilts the depths, so the Marge and the Leeg are one asymmetry". Real groups add exactly those leans and standings, and the mirror breaks.

The unit of balance is the triad: three people and their three bonds. §VIII.1 now checks its **Trio** against this very theory: "Whether three friends and enemies sit easily is the product of their three signs, which no single pair carries", and the triangle that online networks avoid most "is a member whose two friends are enemies of each other". The Trio is also "the first in which two can lean together against one". Between the two camps of a balanced group the Trouw is negative. That is the Relatie *Mensen en Parasieten* §X calls a war when it is fought: "a Relatie between two Relaties whose Trouw is negative on the Spectrum they contest", in which "Each Relatie acts as one Partner at the war’s Octaaf, whatever its size". **Grade: Correspondence (measured, partial).**

### 2.2 Every member has a Drempel

**The mechanism.** Granovetter modelled a crowd as people who each join an action once enough others have joined. Each person's threshold is the number of others who must act first. Take a hundred people with thresholds 0, 1, 2, … 99. The person with threshold 0 starts, which brings in the person with threshold 1, and so on until all hundred riot. Now change one person: the one with threshold 1 has threshold 2 instead. The instigator acts alone and no one follows (Granovetter 1978). A calculation for this entry reproduces both outcomes: a hundred participants, then one. The population mean moves only from 49.50 to 49.51, and the population standard deviation from 28.87 to 28.85. What decides is the hole in the low end of the full distribution. This is a proof of sensitivity in a specified threshold model, not evidence that real crowds have those exact integer thresholds.

**The evidence.** Centola built online communities with designed network structures and watched a health behaviour spread. People were much more likely to adopt it when they received reinforcement from several neighbours, and the behaviour spread farther and faster through clustered networks than through random ones (Centola 2010). A second contact made adoption much more likely and a third somewhat more; beyond that, the sample was too small to tell. Schelling had shown earlier, in models of where people choose to live, that the interplay of individual choices produces far more separation than the choices themselves would suggest. In his words, "there is no simple correspondence of individual incentive to collective results", and "Inferences about individual motives can usually not be drawn from aggregate patterns" (Schelling 1971).

**The mapping.** The Speelgoed's Drempel is personal and local: "It is always read in a specific context, never against one global standard" (§II.2). Both poles stay available to every crowd, and which one it reaches can turn on a single member. **Grade: Correspondence (measured).**

### 2.3 The Marge: a convention resists until a critical mass moves it

**The evidence.** Centola, Becker, Brackbill and Baronchelli let groups of 24 people play an online naming game. Each group settled on a convention, then committed confederates pushed an alternative across repeated trials. The predicted tipping region was around 25%; the empirical results were compatible with a threshold in the roughly 20–30% range over the short task, rather than a universal constant (Centola et al. 2018). A different, simple majority-game model can put its critical fraction near 10%, and below that model's boundary the old convention persists for a time that grows rapidly with population size (Xie et al. 2011). The measured 25% and the modelled 10% are therefore not conflicting estimates of one universal constant; they come from different interaction rules, memories, group sizes and timescales.

**The mapping.** Forming a convention from nothing needs no committed minority. Overturning an established one can require a committed push, although the alternative is equally coordinative. The established mode gives way only when that push exceeds a setting-specific threshold. That is the **Marge**: "The way into a mode is never the way out" (*Formal Structure* §VI). In the model, below the critical mass, the old convention is not permanent: it holds for a time that grows rapidly with the number of members. That is an analogue of delayed escape, not a measured value of the Speelgoed's Wijk. **Grade: Correspondence (measured, setting-specific).**

### 2.4 Bonds that are not fed fade

**The evidence.** Roberts and Dunbar followed the self-reported and call-recorded personal networks of 25 students in one English city for 18 months, as they left school for university or work. Reported emotional closeness rose for family and fell for friends. Of the friends in a person's innermost circle at the start, 48.6% were still there at the end; of the family members, 70.3% were. Relationships with family showed "no tendency to decline in quality with time or separation" in this sample. Friendship decay was slower with extra contact: more talk for women and more shared activity for men in the authors' analysis (Roberts & Dunbar 2015). The sample is small, selected at one life transition, and self-report/comparison patterns may not generalise to every friendship or family system.

**The mapping.** §VI.5: persistence "is paid for out of that ongoing traffic". A friendship that stops being fed fades toward the outer circles, as Stilte's Trek would move it. Family ties held through time and separation, so something else holds them. The Speelgoed would read that as Greep from the wider family, the bonds around the bond: Greep keeps the Marge deep (§VI.5), and *Formal Structure* §II has Diepte fade only at the looks a Zelf takes at itself, "the more slowly the more the Relatie holds besides it". That is a reading, not a finding. **Grade: Correspondence (measured).**

### 2.5 The social signature

**The evidence.** Saramäki and colleagues combined mobile-phone records and surveys from 24 students over 18 months, as they left school for university or work. For a given person, the rank distribution of calls was more stable over time than the identities of the people occupying the ranks (Saramäki et al. 2014). At the cohort level, average distributions were stable despite substantial turnover; individual ranks also moved, and only 42% of the top-ranked alters retained their exact rank across the first six-month transition. The authors interpret the pattern through finite time and relational effort. Like §2.4, this rests on a small life-transition sample and on calls as one channel, not all human contact.

**The mapping.** The social signature is a shape, not a total. It says that the way a person's positive Trouw is spread across their bonds persists while the members change. The Speelgoed now states such a budget itself: a Lid takes its looks "one at a time, at the pace of its Zelf, or inside a Brein as its share of the Brein’s own, and shares them among all it perceives towards which Stilte stands open, so the more of them there are, the fewer each gets" (§VIII.5), and its own Check cites a study of phone calls in which time limits how strong the ties of a large network can be. A new bond is then fed at the expense of others. The few people at the top of the signature, who receive a large share of the contact, are the Speelgoed's Maxim made measurable: "Cherish those closest to you; the rest is fleeting." **Grade: Correspondence (measured).**

---

## 3. The Primitives at This Octaaf

### 3.1 Eigen and Echo on each side of a bond

The neuroscience Octaaf found that Trouw can only be measured on pairs (*Neuroscience Octaaf* §3.2). This Octaaf can say what goes wrong when each member reads the bond alone. Almaatouq and colleagues asked 84 students on one course to rate their relationship with every other student and predict how each would rate them back. On their explicit-friendship graph, 53% of the 775 reported friendships pointed in both directions (413 of 775), though 94% of friendship nominations were expected to be reciprocal. Similar reciprocity rates, from 34% to 53%, appeared in five other self-report datasets (Almaatouq et al. 2016). That shows frequent mismatch between accounts; it does not make an unreturned nomination equivalent to an absent relationship, because wording, closeness cutoffs, timing and omission all matter.

In Speelgoed terms, each person's own rating is their side of the bond, their Eigen on it, and §IX allows the two sides to differ: "the two never perceive each other equally", and it cites this same study as a Check of Zweven. Each person's prediction of the other's rating is their Echo of the partner. The gap between that prediction and the partner's actual rating is the Echo-gap. §X says the Speelgoed "can always say *how wrong* a Partner currently is about the other", though "No Relatie inside the Veld can say it"; here the gap was measured from outside, and it was large. Neither rating alone is the Trouw, which is "one value for both" (*Formal Structure* §II) and can only be read on the pair. Hostility is more one-sided still: in the online game of §2.1, negative interactions were less often returned than positive ones (Szell, Lambiotte & Thurner 2010). **Grade: Correspondence (measured).**

### 3.2 Trouw of low weight: the strength of weak ties

Granovetter argued that the people we are close to tend to know each other, so they mostly tell us what our own circle already knows. Weak ties reach other circles, and they carry what our circle has not heard (Granovetter 1973). A large set of randomised LinkedIn recommendation experiments varied which connections people received. Among more than 20 million people over five years, the variation increased platform-observed job transitions through ties of intermediate overlap; the shape differed by the operational measure of weak ties and the industrial setting (Rajkumar et al. 2022). This is causal evidence for the recommendation-algorithm pathway in that setting. It does not cover jobs absent from LinkedIn, every occupation or country, or ties formed without the platform, and a huge sample can make a small effect statistically secure without making it large in human terms.

The Speelgoed now names what is new to a Relatie: what a look brings beyond what its reader is used to, ν(π), and a Diepte grows only by what a look brings beyond its Gewenning (*Formal Structure* §II). A tie seldom looked at holds little Gewenning, so each look at it brings more. That reads the second measure, how often people interacted, at the level of one Relatie; it is a reading, not a finding. §X's Gericht makes such Echoes noisier as well: "the less a Relatie is held, the later its Echoes close and the more often it misreads". That weak ties bring the news is still mostly a fact about where they sit in the network: they bridge circles that strong ties keep closed. It is recorded here at the Octaaf level. **Grade: Open.**

### 3.3 Masker: private truths, public lies

**The evidence.** Prentice and Miller asked students how comfortable they were with drinking on campus, and how comfortable they thought the average student was. In four studies, students believed they were more uncomfortable with campus drinking than the average student was, a belief that cannot be true of the average student. This is *pluralistic ignorance*. Over a semester, male students shifted their attitudes toward the norm they wrongly believed in. Students who felt most out of step also felt most alienated from campus, "even though that deviance was illusory" (Prentice & Miller 1993).

Kuran built a theory of revolution on the same gap. By hiding their opposition to their governments, Eastern Europeans before 1989 "misled everyone, including themselves, as to the possibility of a successful uprising", and gave the regimes "an aura of invincibility". Public opposition "was poised to grow explosively if ever enough people lost their fear of exposing their private preferences". His theory predicts that revolutions "will inevitably continue to catch the world by surprise" (Kuran 1991).

**The mapping.** This is a population of Maskers. Each presents an Eigen that differs from the true one, and each Partner's "Echo tracks the Masker, and the true Eigen stays hidden behind it" (§X). Combined with the thresholds of §2.2, the masks hide the true Eigens, so no one can see how close each member, or the crowd, stands to its crossing. A **Leugen** "holds until a commitment is demanded that the true Eigen must actually make" (§X). When enough masks drop, each unmasking lowers the cost of the next, and the cascade arrives as a surprise. The wearer's Verlies of §X, "felt as stress, and as the pain of emptiness", has a possible echo here: students who felt most out of step also felt most alienated, and §X says it is felt fully by one "whose true Eigen sits far from what it presents". The study, though, measured perceived deviance, not the effort of hiding it. **Grade: Correspondence**, measured for pluralistic ignorance; Kuran's account is an interpretation of history.

### 3.4 Rouw: bonds that ended centuries ago

**The evidence.** Nunn and Wantchekon combined contemporary survey data from Africa with reconstructed exposure to the slave trades. In their main specifications, greater historical exposure is associated with lower trust today, and the authors use geographical, instrument-based and mediation analyses to support a causal and partly cultural interpretation (Nunn & Wantchekon 2011). A later replication reproduces the original Afrobarometer wave but does not reproduce all central results in later waves (Zanella 2025). Voigtländer and Voth traced anti-Jewish violence in German towns across centuries. In their sample, medieval pogroms predict several twentieth-century outcomes, while cities with more trade or immigration show less persistence; the findings are supported by robustness tests, but are not experimental (Voigtländer & Voth 2012). A broader reanalysis argued that both persistence findings shrink when particular extreme regions are excluded (Kelly 2020); its sensitivity checks are methodological, not a clean disproof.

**The mapping.** §IX.10 says an Echo outlives its Relatie and becomes "more and more a record of the one that keeps it than of the one it lost". The measured distrust is no longer aimed at particular raiders; in the authors' interpretation, it is carried partly as a general cultural norm. The people who carry it never met the partners of the bond that ended, so if this is Rouw, the mourner is the group rather than each person (§5, item 6). Lower persistence where trade or immigration was high is consistent with §IX.10, where new Relaties "form, but beside the Rouw, never instead of it" and "How loud a Rouw runs is the Instantie’s choice". The Speelgoed permits that reading without predicting it. New bonds quieting an old Rouw and weaker intergenerational transmission cannot be separated by these observations alone. **Grade: Correspondence (observational and disputed).**

### 3.5 Counts: the layers of a life

**The evidence.** Several personal-network analyses sort contacts into widening layers whose approximate centres are often 5, 15, 50 and 150. In more than 185,000 personal communication networks drawn from Facebook and Twitter, a similar sequence appeared, with an innermost layer near 1.5 (Dunbar et al. 2015). Across several kinds of human grouping, Zhou and colleagues reported a recurring ratio near three—roughly 3–5, 9–15 and 30–45—and extensions to larger gatherings (Zhou et al. 2005). In one Christmas-card study, full networks averaged 153.5 people, or 124.9 after restricting to people contacted directly (Hill & Dunbar 2003). The figure 150 was originally an extrapolation from a primate regression of group size on relative neocortex size, not an observed upper bound on human cognition (Dunbar 1993).

**The dispute.** That derivation has been reanalysed. Using different methods on complementary datasets, Lindenfors, Wartel and Lind obtained average group-size estimates of 69–109 and 16–42, with 95% confidence intervals of about 4–520 and 2–336. The width makes one precise extrapolated number indefensible, and the estimate is an average rather than an upper cognitive capacity (Lindenfors, Wartel & Lind 2021). The critique targets the brain-size route to 150. It does not by itself erase communication-layer regularities, but those online or survey layers are descriptive distributions, not independent proof of the proposed cognitive limit.

**The test.** These layers are circles around one person, not groups whose members are mutually bound, so they test §VIII only loosely. The quoted layer sizes are rounded centres with substantial spread. Their useful regularity is the roughly threefold ratio, not an exact 150-person boundary. §VIII counts what a gathering could hold, 2ⁿ − n − 1 Relaties of two or more, and concludes: "A gathering of more than a few therefore lasts only by arrangement: by nesting". Read only as an illustration, 5, 15, 45 and 135 triple in turn. §VIII.2 cites the empirical threefold pattern as a Check: "one person’s circles of acquaintance grow about threefold from layer to layer". If the circles were bound groups, each could be a Trio of the circle inside it, as in §VIII.5's "Trios of Trios of Trios"; the studies here do not establish that. **Grade: Correspondence (descriptive, loose).**

The number 150 has no place in the Speelgoed's own arithmetic. §VIII.2 notes, as a separate Check, that Hutterite colonies split in two at about 130 to 160 people. The best-known layer of human social life lies near the same size, a number that is itself disputed, and the series does not end there. **Grade: Open** (§5, item 2).

### 3.6 The Triniteit: what this entry leaves open

§V.1 says that being God or Godin "is a claim about one Relatie, of one Octaaf, not a rank a thing keeps", that an older title "stays behind" in an Octaaf that relies on a Relatie, and that "The larger Relatie must find its own God and Godin, fresh among its own Leden." A society is such a whole. This entry does not assign its God and Godin (§5, item 1).

### 3.7 Tijd: time slows without company

§IV.1: "Left alone, a Zelf loses the quickening of every bond it held across and runs on its own pace, and its Stilte widens into loneliness: it slows, save where what held it kept it slower than its own pace even with that quickening, and there leaving quickens it." At this Octaaf the slowing branch can be asked about directly: how fast is time passing for you? That judgment is distinct from judging how long something lasted (*Neuroscience Octaaf* §3.11).

The Covid-19 lockdowns of 2020 thinned social contact for whole populations. In the United Kingdom, over 80% of respondents found the passage of time distorted. A slower passage of time during the day went with greater age, more stress, less to do and lower satisfaction with their social contact; across a whole week, only age and social satisfaction predicted it (Ogden 2020). In France, time seemed to pass more slowly than before the lockdown, mainly with boredom, and to a lesser extent with feeling less happy and sleeping badly (Martinelli et al. 2021). **Grade: Correspondence** (measured; online surveys). They show an association, not that loneliness causes the slowing.

---

## 4. Where the Speelgoed Meets Resistance

**4.1 Status, not only balance (§II.2).** *Correspondence, kept at this Octaaf.* On social media, the signs of directed links follow status better than balance (§2.1). A positive link often points toward someone seen as higher. The Speelgoed's Trouw stays one shared value per Relatie. The direction belongs to perception, and Waarneming is "The seat of asymmetry" (Lexicon). Status is recorded here as the form that asymmetry takes between people.

**4.2 The width of a social Marge comes from the group (*Formal Structure* §VI).** *Correspondence.* A critical fraction was near 10% in one simple model and near 25% in a small online convention experiment; neither is universal (§2.3). The width arises from relationships, as *Formal Structure* §VI makes the Marge a feature of the landscape. The scientific result is the setting-specific threshold, not one social constant.

**4.3 The layers of a life (§VIII).** *Open.* The measured layers are circles around one person rather than bound groups (§3.5). What they show, a ratio near three, is open to a reading as nested Trios, and §VIII.2 now cites the series; whether the circles are Relaties at all is not shown.

---

## 5. Open Problems

1. **The God and Godin of a society.** §V.1 asks every higher whole to find its own, "fresh among its own Leden". Which bond in a society is its God, which its Godin, and what Medium does their union sustain?
2. **Which 150?** The best-known descriptive layer of human social life lies near 150, but the original brain-size extrapolation cannot fix one precise cognitive limit; Hutterite colonies split near the same size (§VIII.2); and the series of layers goes on past it. Does §VIII.5's arithmetic of looks set a count at which a flat gathering must nest or split, and if so, which descriptive layer should the comparison use?
3. **Nesting by threes.** If the circles of a life were bound groups, would each be a Trio of the one inside it (§3.5)? And what is the innermost circle of one or two?
4. **What frees a group held in strain?** A group can rest in a dip of a specified balance landscape. In the constrained model it can be freed by repairs that temporarily make the landscape worse (§2.1). In real groups, what plays that role: Stilte's Trek, a new member, a departure, or a common enemy (*Mensen en Parasieten* §X)?
5. **When do the masks fall?** Can a population's hidden Eigens be read before the cascade (§3.3), or is surprise built in, as Kuran predicts?
6. **Whose Rouw is inherited distrust?** The people who carry it never met the partners of the bond that ended (§3.4). Is it each person's Rouw, or the Rouw of the group they belong to? The Speelgoed gives every Relatie of Leden a Zelf of its own (§I), and a newborn "a Zelf begun in the Trek of what bore it, a Diepte that begins at its first hearing of it" (§IX.3).
7. **Tijd.** Felt time slowed when social contact thinned (§3.7). Does it quicken again as bonds return, and do people who keep time together, clapping or walking in step, share a felt pace as well as a rhythm?

---

## 6. Closing

The social Octaaf is where the Speelgoed comes home. A group's landscape can be read through friendly and hostile signs, though only specified graph dynamics produce a guaranteed balance. A crowd's outcome can turn on the Drempel of a single member; its average cannot tell which way a threshold model goes. An established convention resists until a setting-specific committed push moves it. Friendships that are not fed fade in one small life-transition sample, while family ties hold better, and a few people persistently receive most of each person's calls. In another measured group, most friendships were believed to be mutual, and only about half were. A large platform experiment shows how weak recommendation ties can aid job mobility in that setting. Masks can hide how close people stand to a Drempel. Historical associations can persist for centuries, but observational strategies cannot make every mechanism certain.

Personal-network layers often grow by roughly three, a descriptive pattern the Speelgoed cites for its own nesting; the best-known figure near 150 is not a derived cognitive ceiling.

That is the *how*. The *why* is for the Speelgoed to say.

---

## Revision Note

On 17 October 2026 this entry was aligned with the rebuilt Speelgoed. Section numbers here are unchanged.

- Every quotation and section reference now points to the current text (the Van Motor is now Stilte's Trek and its Wijk, the Koppel is the Relatie, Pijn is the wearer's Verlies, §VIII.3 is §VIII.5, §VIII.7 is §VIII.13, and the chapter on war is now §XVI).
- The prime typology and the Ronde are retired, so §3.5 now reads the layers of a life against the counts and nesting of §V, which cite the same series; the coincidence with the Ronde's wrap near 150 is gone, and §5, item 2 asks about 150 anew.
- §V.1 now checks its Trio against structural balance, and §V.5 states the finite budget of looks that §2.5 had to assume.
- The symmetric camps of §2.1 are now read as a limit of the landscape of §VIII.5, where the Leeg tilts the depths.

On 20 October 2026 this entry was aligned with the Speelgoed of that date, which now comes in four Schriften:

- Section references follow the new numbering, and quotations its wording.
- Trouw no longer moves toward Gewenning. It changes at a Relatie's own Vonken, and enough Verliezen turn a bond into an enmity (§2.1); family ties are read through Greep and the slow fading of Diepte (§2.4).
- The Speelgoed now names what a look brings beyond what its reader is used to, so §3.2 reads part of the strength of weak ties through it; the grade stays Open.
- The Trinary Root is now the Triniteit (§3.6).

On 21 October 2026 the Speelgoed's §VI gained a first section, What a binding holds, so references to its Warmte, Bloei and Doem, Stilte’s Trek and Holding now read §VI.2 to §VI.5.

Later on 21 October 2026 the Speelgoed's Schrift IV gained a chapter, De Vlinderweg, so War now reads §LI.

On 22 October 2026 the Speelgoed's §LI.1 came to read each side of a war as one Partner, and its §VIII.5 to have a Lid take its looks one at a time, so §2.1 and §2.5 quote that wording.

On 23 October 2026 the Speelgoed's Schrift IV, now Mensen en Parasieten, gained four chapters before War, so War now reads §LV.

On 26 October 2026 the Speelgoed's Schrift IV gained Het Weer before War, so War now reads §LVI, and §IX.9's new Relaties form beside the Rouw "never instead of it", which §3.4 quotes.

On 2 November 2026 the Speelgoed's chapter numbers came to restart in every Schrift, so references to its later Schriften now name them: the former §XIV to §XXVII are *Formal Structure* §I to §XIV, the Octaaf chapters of the Weefsel read *Weefsel*, and De Berg to War read *Mensen en Parasieten*. Its §3.3 quotes the new wording of the Masker in §X.

On 30 November 2026 the title quotation was aligned with the rebuilt *Weefsel*: a God/Godin claim belongs to one Relatie in one Octaaf, and the larger Relatie must find fresh poles among its own Leden. The society mapping remains unassigned and Open.

Later on 30 November 2026 the social derivations were tightened without adding Speelgoed mechanics. The balance dynamics are now tied to their stated graph rules; threshold outcomes are explicit about micro-gaps and setting-specific critical fractions; the small-sample, platform and life-transition boundaries are stated; the weak-tie experiment is separated from a universal claim; historical persistence is marked as observational and replication-sensitive; and 150 is kept as a descriptive layer rather than a cognitive bound. The missing-citation and numerical checks were rerun against the revised entry.

---

## References

Almaatouq, A., Radaelli, L., Pentland, A., & Shmueli, E. (2016). Are you your friends' friend? Poor perception of friendship ties limits the ability to promote behavioral change. *PLoS ONE*, 11(3), e0151588. [doi:10.1371/journal.pone.0151588](https://doi.org/10.1371/journal.pone.0151588)

Antal, T., Krapivsky, P. L., & Redner, S. (2005). Dynamics of social balance on networks. *Physical Review E*, 72(3), 036121. [doi:10.1103/PhysRevE.72.036121](https://doi.org/10.1103/PhysRevE.72.036121)

Cartwright, D., & Harary, F. (1956). Structural balance: A generalization of Heider's theory. *Psychological Review*, 63(5), 277-293. [doi:10.1037/h0046049](https://doi.org/10.1037/h0046049)

Centola, D. (2010). The spread of behavior in an online social network experiment. *Science*, 329(5996), 1194-1197. [doi:10.1126/science.1185231](https://doi.org/10.1126/science.1185231)

Centola, D., Becker, J., Brackbill, D., & Baronchelli, A. (2018). Experimental evidence for tipping points in social convention. *Science*, 360(6393), 1116-1119. [doi:10.1126/science.aas8827](https://doi.org/10.1126/science.aas8827)

Dunbar, R. I. M. (1993). Coevolution of neocortical size, group size and language in humans. *Behavioral and Brain Sciences*, 16(4), 681-694. [doi:10.1017/S0140525X00032325](https://doi.org/10.1017/S0140525X00032325)

Dunbar, R. I. M., Arnaboldi, V., Conti, M., & Passarella, A. (2015). The structure of online social networks mirrors those in the offline world. *Social Networks*, 43, 39-47. [doi:10.1016/j.socnet.2015.04.005](https://doi.org/10.1016/j.socnet.2015.04.005)

Granovetter, M. S. (1973). The strength of weak ties. *American Journal of Sociology*, 78(6), 1360-1380. [doi:10.1086/225469](https://doi.org/10.1086/225469)

Granovetter, M. (1978). Threshold models of collective behavior. *American Journal of Sociology*, 83(6), 1420-1443. [doi:10.1086/226707](https://doi.org/10.1086/226707)

Heider, F. (1946). Attitudes and cognitive organization. *The Journal of Psychology*, 21(1), 107-112. [doi:10.1080/00223980.1946.9917275](https://doi.org/10.1080/00223980.1946.9917275)

Hill, R. A., & Dunbar, R. I. M. (2003). Social network size in humans. *Human Nature*, 14(1), 53-72. [doi:10.1007/s12110-003-1016-y](https://doi.org/10.1007/s12110-003-1016-y)

Kelly, M. (2020). Understanding persistence. *CEPR Discussion Paper* DP15246. [SSRN](https://ssrn.com/abstract=3688200)

Kuran, T. (1991). Now out of never: The element of surprise in the East European revolution of 1989. *World Politics*, 44(1), 7-48. [doi:10.2307/2010422](https://doi.org/10.2307/2010422)

Leskovec, J., Huttenlocher, D., & Kleinberg, J. (2010). Signed networks in social media. In *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems* (pp. 1361-1370). [doi:10.1145/1753326.1753532](https://doi.org/10.1145/1753326.1753532)

Lindenfors, P., Wartel, A., & Lind, J. (2021). 'Dunbar's number' deconstructed. *Biology Letters*, 17(5), 20210158. [doi:10.1098/rsbl.2021.0158](https://doi.org/10.1098/rsbl.2021.0158)

Martinelli, N., Gil, S., Belletier, C., Chevalère, J., Dezecache, G., Huguet, P., & Droit-Volet, S. (2021). Time and emotion during lockdown and the Covid-19 epidemic: Determinants of our experience of time? *Frontiers in Psychology*, 11, 616169. [doi:10.3389/fpsyg.2020.616169](https://doi.org/10.3389/fpsyg.2020.616169)

Marvel, S. A., Strogatz, S. H., & Kleinberg, J. M. (2009). Energy landscape of social balance. *Physical Review Letters*, 103(19), 198701. [doi:10.1103/PhysRevLett.103.198701](https://doi.org/10.1103/PhysRevLett.103.198701)

Nunn, N., & Wantchekon, L. (2011). The slave trade and the origins of mistrust in Africa. *American Economic Review*, 101(7), 3221-3252. [doi:10.1257/aer.101.7.3221](https://doi.org/10.1257/aer.101.7.3221)

Ogden, R. S. (2020). The passage of time during the UK Covid-19 lockdown. *PLoS ONE*, 15(7), e0235871. [doi:10.1371/journal.pone.0235871](https://doi.org/10.1371/journal.pone.0235871)

Prentice, D. A., & Miller, D. T. (1993). Pluralistic ignorance and alcohol use on campus: Some consequences of misperceiving the social norm. *Journal of Personality and Social Psychology*, 64(2), 243-256. [doi:10.1037/0022-3514.64.2.243](https://doi.org/10.1037/0022-3514.64.2.243)

Rajkumar, K., Saint-Jacques, G., Bojinov, I., Brynjolfsson, E., & Aral, S. (2022). A causal test of the strength of weak ties. *Science*, 377(6612), 1304-1310. [doi:10.1126/science.abl4476](https://doi.org/10.1126/science.abl4476)

Roberts, S. G. B., & Dunbar, R. I. M. (2015). Managing relationship decay: Network, gender, and contextual effects. *Human Nature*, 26(4), 426-450. [doi:10.1007/s12110-015-9242-7](https://doi.org/10.1007/s12110-015-9242-7)

Saramäki, J., Leicht, E. A., López, E., Roberts, S. G. B., Reed-Tsochas, F., & Dunbar, R. I. M. (2014). Persistence of social signatures in human communication. *Proceedings of the National Academy of Sciences*, 111(3), 942-947. [doi:10.1073/pnas.1308540110](https://doi.org/10.1073/pnas.1308540110)

Schelling, T. C. (1971). Dynamic models of segregation. *The Journal of Mathematical Sociology*, 1(2), 143-186. [doi:10.1080/0022250X.1971.9989794](https://doi.org/10.1080/0022250X.1971.9989794)

Szell, M., Lambiotte, R., & Thurner, S. (2010). Multirelational organization of large-scale social networks in an online world. *Proceedings of the National Academy of Sciences*, 107(31), 13636-13641. [doi:10.1073/pnas.1004008107](https://doi.org/10.1073/pnas.1004008107)

Voigtländer, N., & Voth, H.-J. (2012). Persecution perpetuated: The medieval origins of anti-Semitic violence in Nazi Germany. *The Quarterly Journal of Economics*, 127(3), 1339-1392. [doi:10.1093/qje/qjs019](https://doi.org/10.1093/qje/qjs019)

Xie, J., Sreenivasan, S., Korniss, G., Zhang, W., Lim, C., & Szymanski, B. K. (2011). Social consensus through the influence of committed minorities. *Physical Review E*, 84(1), 011130. [doi:10.1103/PhysRevE.84.011130](https://doi.org/10.1103/PhysRevE.84.011130)

Zanella, G. (2025). The slave trade and the origins of mistrust in Africa: A replication study of Nunn and Wantchekon (2011). *Journal of Comments and Replications in Economics*, 4, article 2025-1, 1-12. [doi:10.18718/81781.40](https://doi.org/10.18718/81781.40)

Zhou, W.-X., Sornette, D., Hill, R. A., & Dunbar, R. I. M. (2005). Discrete hierarchical organization of social group sizes. *Proceedings of the Royal Society B*, 272(1561), 439-444. [doi:10.1098/rspb.2004.2970](https://doi.org/10.1098/rspb.2004.2970)

---
