
"""prepping monthly Chicago birding data for the interactive map."""

from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "source"
OUTPUT = ROOT / "data" / "processed"

OUTPUT.mkdir(parents=True, exist_ok=True)


# checklist dates and community areas
checklists = pd.read_csv(
    DATA / "chicago_checklists_2020_2024.csv",
    usecols=[
        "SAMPLING EVENT IDENTIFIER",
        "OBSERVATION DATE",
        "community",
    ],
)

# bird observations
observations = pd.read_csv(
    DATA / "chicago_bird_observations_2020_2024.csv.gz",
    usecols=[
        "CATEGORY",
        "SCIENTIFIC NAME",
        "OBSERVATION COUNT",
        "OBSERVATION DATE",
        "community",
    ],
)

# species-level observations
observations = observations[observations["CATEGORY"] == "species"].copy()

#prep the dates and community names
for df in [checklists, observations]:
    dates = pd.to_datetime(df["OBSERVATION DATE"], errors="coerce")
    df["year"] = dates.dt.year
    df["month"] = dates.dt.month
    df["community"] = df["community"].str.strip().str.upper()

# convert recorded bird counts to numbers--
# Unspecified counts remain missing
observations["birds"] = pd.to_numeric(
    observations["OBSERVATION COUNT"],
    errors="coerce",
)

# count distinct submitted checklists
monthly_checklists = checklists.groupby(
    ["community", "year", "month"], as_index=False
).agg(
    checklists=("SAMPLING EVENT IDENTIFIER", "nunique")
)

#count species and sum birds with numeric counts
monthly_birds = observations.groupby(
    ["community", "year", "month"], as_index=False
).agg(
    species=("SCIENTIFIC NAME", "nunique"),
    birds_counted=("birds", lambda x: x.sum(min_count=1)),
)

# Combine the two summaries
monthly = monthly_checklists.merge(
    monthly_birds,
    on=["community", "year", "month"],
    how="left",
)

# save a small file for the interactive??
monthly.to_csv(
    OUTPUT / "community_monthly.csv",
    index=False,
)

print(monthly.head())
print(f"\nCreated {len(monthly)} rows.")
