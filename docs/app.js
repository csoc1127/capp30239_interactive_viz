

// checklist activity
let sightings = {};

const startButton = document.getElementById("start-demo");
const recordPanel = document.getElementById("record-demo");
const finishButton = document.getElementById("finish-demo");
const resultPanel = document.getElementById("result-demo");
const sightingList = document.getElementById("sighting-list");

startButton.addEventListener("click", () => {
    startButton.hidden = true;
    recordPanel.hidden = false;
});

// record the birds the visitor selects
document.querySelectorAll(".record-bird").forEach(button => {
    button.addEventListener("click", () => {
        const name = button.dataset.name;
        const count = Number(button.dataset.count);

        sightings[name] = (sightings[name] || 0) + count;

        sightingList.textContent = Object.entries(sightings)
            .map(([bird, total]) => `${bird}: ${total}`)
            .join(" | ");

        finishButton.disabled = false;
    });
});


// example checklist
finishButton.addEventListener("click", () => {
    const speciesCount = Object.keys(sightings).length;

    const birdCount = Object.values(sightings)
        .reduce((total, count) => total + count, 0);

    document.getElementById("checklist-result").textContent =
        `1 checklist | ${speciesCount} species | ${birdCount} birds counted`;

    recordPanel.hidden = true;
    resultPanel.hidden = false;
});


// let the visitor try again
document.getElementById("restart-demo").addEventListener("click", () => {
    sightings = {};
    resultPanel.hidden = true;
    recordPanel.hidden = true;
    startButton.hidden = false;
    finishButton.disabled = true;
    sightingList.textContent = "No birds recorded yet.";
});



// keep the map focused on chicago
const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.stadiamaps.com/styles/stamen_watercolor.json",
    center: [-87.6298, 41.8781],
    zoom: 10,
    minZoom: 9.5,
    maxZoom: 16,
    scrollZoom: true,
    maxBounds: [
        [-88.4, 41.2],
        [-87.0, 42.35]
    ]
});

map.addControl(new maplibregl.NavigationControl());



map.on("load", async () => {
    // load the community boundaries and monthly birding data
    const areas = await d3.json("data/community_areas.geojson");
    const monthly = await d3.csv("data/community_monthly.csv", d3.autoType);

    // START w January 2024 -- just jan for now, but could be made dynamic
    const january = monthly.filter(d => d.year === 2024 && d.month === 1);

    // match each community area to its monthly bird counts
    const birdData = new Map(
        january.map(d => [d.community.trim().toUpperCase(), d])
    );

    // build out one point for each community with reports that month
    const points = {
        type: "FeatureCollection",
        features: areas.features.flatMap(area => {
            const name = area.properties.community.trim().toUpperCase();
            const record = birdData.get(name);

            if (!record) {
                return [];
            }

            return [{
                type: "Feature",
                geometry: {
                    type: "Point",
                    coordinates: d3.geoCentroid(area)
                },
                properties: {
                    community: name,
                    birds: record.birds_counted ?? 0,
                    species: record.species,
                    checklists: record.checklists
                }
            }];
        })
    };





    // points to MapLibre

    map.addSource("bird-data", {
        type: "geojson",
        data: points
    });

    // circles sized by birds counted, colors can figure out later
    map.addLayer({
        id: "bird-circles",
        type: "circle",
        source: "bird-data",
        paint: {
            "circle-color": "#7A2137",
            "circle-opacity": 0.65,
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 1,
            "circle-radius": [
                "interpolate",
                ["linear"],
                ["get", "birds"],
                0, 3,
                1000, 6,
                10000, 13,
                50000, 23
            ]
        }
    });
// click dropdown for users choose what the circle sizes represent
const scales = {
    birds: [0, 3, 1000, 6, 10000, 13, 50000, 23],
    species: [0, 3, 25, 7, 75, 13, 150, 23],
    checklists: [0, 3, 10, 6, 100, 13, 500, 23]
};

document.getElementById("metric").addEventListener("change", function () {
    const metric = this.value;

    map.setPaintProperty("bird-circles", "circle-radius", [
        "interpolate",
        ["linear"],
        ["coalesce", ["get", metric], 0],
        ...scales[metric]
    ]);
});
    // click a circle to read its birding totals.
    map.on("click", "bird-circles", event => {
        const place = event.features[0].properties;

        new maplibregl.Popup()
            .setLngLat(event.lngLat)
            .setText(
            `${place.community}: ${Number(place.birds).toLocaleString()} birds reported in January 
            2024`)
            .addTo(map);
    });

    console.log(`Displayed ${points.features.length} community areas.`);
});
