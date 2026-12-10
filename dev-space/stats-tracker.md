# Stats tracker

The stats page (`/ad-networks/stats`) is rebuilt from scratch, one chart at a time, in this order.
Tick **Working** when a chart starts and **Done** when Teja approves it.

## Stats page

| #   | Chart                       | The question it answers                                    | Notes                                                                                   | Working | Done |
| --- | --------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------- | ---- |
| 1   | Reach ladder (main chart)   | Is this network for big sites or small ones?               | Each network's managed sites split by Chrome rank. "Not ranked" means missing from Chrome's list, not low traffic. | [x]     | [ ]  |
| 2   | Domain age vs DR            | Which networks are for starter sites, which for premium?   | One bubble per network; a sorted list on phones. Ahrefs credit.                         | [x]     | [ ]  |
| 3   | Managed sites by domain year | Do new sites get into managed networks?                   | Column chart by registration year.                                                      | [x]     | [ ]  |
| 4   | What sites at my level run  | Which networks do sites like mine use?                     | Same DR / Chrome rank switch as the niche pages, across all sites.                      | [x]     | [ ]  |
| 5   | Growing, shrinking, switching | Which networks are sites joining, leaving, moving to?    | Net change plus top switches. History starts around Oct 19; say so in one line.         | [x]     | [ ]  |
| 6   | Networks per site and pairs | How many networks does a site run, and which go together?  | Top 10 pairs as a list, no matrix.                                                      | [x]     | [ ]  |
| 7   | Managed vs self-run         | How many sites hand their ads to one manager?              | Skipped: chart 3 already explains managed.                                                              | [ ]     | [ ]  |
| 8   | Platforms × networks        | Which networks do sites on each platform use?              | Last. Expanded: more platforms than the big 5–6.                                        | [x]     | [ ]  |

Not doing here: biggest networks by share (the directory page already shows it).

Not decided: a small line of headline numbers at the top (sites checked, listed, managed, networks).

## Network pages

| #   | Section          | The question it answers                         | Notes                                                                                           | Working | Done |
| --- | ---------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------- | ---- |
| 1   | Recently joined  | What kind of sites got in lately?               | Sites that joined last month and their stats (DR, rank, age) as a chart. Hidden when fewer than 50 joined that month. | [x]     | [ ]  |
