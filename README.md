
# A Year of Birding in Chicago

**Live site:** [A Year of Birding in Chicago](https://csoc1127.github.io/capp30239_interactive_viz/)

An interactive field guide to a year of birding in Chicago, built for CAPP 30239 (Data Visualization for Policy Analysis) at the University of Chicago. This project builds on my static project, *Chicago's Birders and Birds*.

## What's on the page

1. **A practice checklist.** Spend a short, made-up morning birding. You'll encounter a squirrel, two robins, a cardinal you only hear, and a flock of geese you have to estimate. I divided the checklist into two halves, *your trip* and *your birds*, to show that a checklist always records the outing, but what you encounter is partly up to luck. Nothing is submitted to eBird.

2. **A month-by-month map of 2024.** Burgundy circles on a watercolor map represent Chicago's 77 community areas. Move through the months and switch between checklists submitted, species reported, and birds counted. Each measure uses the same scale throughout the year so months can be compared.

3. **A D3 community chart.** Click a circle to see a bar chart of that community's activity across all twelve months. The selected month is highlighted, with its checklist, species, and bird counts listed above. The chart starts on Uptown, home to Montrose Point, where more birds were counted than in any other community area in every month of 2024.

## Birds reported vs. birding effort

One of the things I found most interesting while working with eBird data is how much the data tell us about people, not just birds. These data tell us **what birders reported**, not how many birds live in Chicago. A neighborhood with lots of checklists may simply have lots of birders, and the same bird can be counted on multiple checklists.

Rather than writing one long disclaimer, I wanted to make this distinction apparent throughout the site:

- The practice checklist separates the trip from the birds.
- The map lets readers switch between measures and see how the patterns change.
- The community panel shows all three counts side by side, with a short reminder below the chart.

Showing all three measures on the map at once made the lakefront particularly crowded. Instead, the map shows one measure at a time, and neighborhood panel shows all three for one place.

## Data

- **eBird Basic Dataset** (Cornell Lab of Ornithology, August 2026 release): 218,781 Chicago checklists and 335 species reported from 2020 to 2024.
- **City of Chicago community area boundaries:** 77 community areas.

I used pandas in `src/prepare_monthly.py` to summarize the raw data into `data/processed/community_monthly.csv`, with one row per community area, year, and month.

| Column | Meaning |
| --- | --- |
| `checklists` | Distinct checklists submitted |
| `species` | Distinct species reported |
| `birds_counted` | Sum of numeric bird counts |

A few notes on the data:

- If no checklists were submitted in a community during a given month, the map shows no circle and the chart shows a dash rather than a zero.
- About 2% of species records use "X" (seen but not counted) instead of a number. These are left out of `birds_counted`, not treated as zero.
- Circles sit at the geographic center of each community area, not where the birds were actually observed.
- 76 of Chicago's 77 community areas have reports in 2024. Burnside has none.

The raw eBird files (about 96 MB) stay in `data/source/` and are not committed to the repository.

## Run it locally

    cd docs
    python3 -m http.server 8000

Open `http://localhost:8000` in your browser.

To rebuild the monthly data from the raw files:

    uv run --with pandas python src/prepare_monthly.py
    cp data/processed/community_monthly.csv docs/data/

## Built with

HTML, CSS, JavaScript, [MapLibre GL JS](https://maplibre.org/) for the map, and [D3](https://d3js.org/) for the community chart and checklist animation.

## Credits

- Basemap: [Stadia Maps](https://stadiamaps.com/), [Stamen Design](https://stamen.com/), and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Bird data: [eBird](https://ebird.org/), Cornell Lab of Ornithology
- Cardinal song: Giuseppe Speranza, [XC468374](https://xeno-canto.org/468374), xeno-canto, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- Typeface: IM Fell DW Pica by Igino Marini