# A Year of Birding in Chicago


## Goal
My goal is to create an interactive map that lets readers explore how the birds reported in Chicago change throughout the year, both by season and across the city.

This project builds on my static visualization, *Chicago's Birders and Birds*, which explored bird observations alongside the people reporting them. I'm keeping that connection, but shifting the focus toward how bird sightings vary by location and time.

I'm using MapLibre and a watercolor basemap to make the experience feel a little more like exploring a field guide. I wanted to stick with the natural world and vibe visually. Eventually, readers will be able to move through the months, compare bird counts and species richness, and explore which birds are being reported in different parts of Chicago.

## Data Challenges

I'm using real eBird observations from 2020–2024, not mock data. I've processed the original dataset into monthly summaries for Chicago's 77 community areas, including the number of checklists submitted, distinct species reported, and birds counted.

The main challenge is distinguishing bird activity from birdwatching activity. And deciding which is more meaningful. More birds reported in a neighborhood does not necessarily mean more birds are present there. It may simply be a popular birdwatching location with more people submitting checklists. This is a lingering issue from the static project and really just demands that I decide which is more meaningful. Otherwise, the project can do two things poorly, instead of one thing well.

There are also some missing species totals, and not every observation includes an exact number of birds.

Visually, many of the largest circles cluster along the lakefront, making it difficult to distinguish nearby comm areas. I'm still working through how to represent those differences without overcrowding the map, or making it straight up ugly.

## Walk Through

The current prototype opens on a watercolor map of Chicago showing bird observations from January 2024. It is still barebones here.

Each burgundy circle represents a community area, with its size determined by the number of birds reported there that month.

Readers can:

1. Explore the map by zooming and panning around Chicago.
2. Click a circle to see the community area's name and the number of birds reported in January 2024.
3. Compare the sizes and locations of circles to identify where reporting activity is concentrated.

The data is loaded from CSV and GeoJSON files. The website uses MapLibre for the map, D3 for processing geographic and tabular data, and a separate CSS file for the  styling.

Next, I want to add a month slider so readers can watch the patterns change throughout the year. I also plan to let readers compare different measures and click on an area to see which species were reported there. 

I've been thinking about adding more interactive elements, like letting the user "Guess" which birds is most popular, or something. Like if you move the interactive tile to a later month it will prompt you with a question the user tries to answer. I think it could help ground the user in the landscape...

## Questions

1. Is the watercolor basemap too visually busy when combined with the data? I love it, I think it's pretty and I was going to look at other colors, but I understand how it can be a lot.
2. Are proportional circles an effective way to show differences between community areas, particularly where they overlap along the lakefront?
3. How can I make the distinction between bird abundance and reporting effort visually clear without overwhelming readers with explanations?