// practice checklist
const startButton = document.getElementById("start-demo");
const checklistCard = document.getElementById("checklist-card");
const nextButton = document.getElementById("next-moment");
const finishButton = document.getElementById("finish-demo");
const resultPanel = document.getElementById("result-demo");
const birdList = document.getElementById("bird-list");
const tripMinutes = document.getElementById("trip-minutes");
const xNote = document.getElementById("x-note");

// every moment in the story, in order
const moments = Array.from(document.querySelectorAll(".moment"));

let current = 0;      // which moment we're on
let minutes = 0;      // time spent so far
let sightings = {};   // bird name -> count, like a python dict

// skip the fade for people who turned off animations on their computer
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


// open the card
startButton.addEventListener("click", () => {
    checklistCard.hidden = false;
    startButton.hidden = true;
});


// keep birding: show the next moment
nextButton.addEventListener("click", () => {
    current += 1;
    showMoment(moments[current]);
});

function showMoment(moment) {
    moment.hidden = false;
    
    // lines marked reveal fade in one after another
    d3.select(moment)
        .selectAll(".reveal")
        .style("opacity", 0)
        .transition()
        .delay((d, i) => reduceMotion ? 0 : 800 + i * 1400)
        .duration(reduceMotion ? 0 : 700)
        .style("opacity", 1);

    // the clock always moves, birds or not
    minutes = Number(moment.dataset.minutes);
    tripMinutes.textContent = `${minutes} minutes`;

    const bird = moment.dataset.bird;
    const count = moment.dataset.count;

    // a bird with a set count goes straight on the list
    if (bird && count) {
        sightings[bird] = Number(count);
        showBirds();
    }

    // a bird with no count means the visitor has to pick one first
    const waitingForChoice = Boolean(bird && !count);
    updateButtons(waitingForChoice);
}


// the goose question
document.querySelectorAll(".flock-choice").forEach(button => {
    button.addEventListener("click", () => {
        const moment = button.closest(".moment");
        const count = button.dataset.count;

        // x means seen but not counted, just like in ebird
        sightings[moment.dataset.bird] = count === "X" ? "X" : Number(count);
        showBirds();

        // lock in the answer
        moment.querySelectorAll(".flock-choice").forEach(choice => {
            choice.disabled = true;
        });
        button.classList.add("chosen");

        updateButtons(false);
    });
});


// show keep birding or finish, never both
function updateButtons(waitingForChoice) {
    const lastMoment = current === moments.length - 1;

    nextButton.hidden = waitingForChoice || lastMoment;
    finishButton.hidden = waitingForChoice || !lastMoment;
}


// redraw the your birds list
function showBirds() {
    birdList.innerHTML = "";

    const entries = Object.entries(sightings);

    if (entries.length === 0) {
        birdList.innerHTML = '<li class="empty">None yet</li>';
        return;
    }

    for (const [name, count] of entries) {
        const item = document.createElement("li");
        item.textContent = count === "X"
            ? `${name} | X (seen, not counted)`
            : `${name} | ${count}`;
        birdList.appendChild(item);
    }
}


// finish the checklist
finishButton.addEventListener("click", () => {
    const counts = Object.values(sightings);
    const species = counts.length;

    // x is not a number, so leave it out of the bird total
    const birds = counts
        .filter(count => count !== "X")
        .reduce((total, count) => total + count, 0);

    // say exactly what this birding session produced
    document.getElementById("checklist-result").textContent =
        `1 practice checklist completed | ${species} species reported | ${birds} birds counted | ${minutes} minutes`;

    xNote.hidden = !counts.includes("X");

    finishButton.hidden = true;
    resultPanel.hidden = false;
});


// start again from the welcome
document.getElementById("restart-demo").addEventListener("click", () => {
    current = 0;
    minutes = 0;
    sightings = {};

    // reset the morning and goose choices
    moments.forEach((moment, index) => {
        moment.hidden = index !== 0;
    });
    document.querySelectorAll(".flock-choice").forEach(choice => {
        choice.disabled = false;
        choice.classList.remove("chosen");
    });

    tripMinutes.textContent = "0 minutes";
    showBirds();
    resultPanel.hidden = true;
    xNote.hidden = true;
    updateButtons(false);

    // close the card before moving back up
    checklistCard.hidden = true;
    startButton.hidden = false;
    startButton.focus({ preventScroll: true });

    // clear any old map anchor and jump to the top
    history.replaceState(null, "", location.pathname + location.search);
    const root = document.documentElement;
    const oldBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";

    requestAnimationFrame(() => {
        document.querySelector("header").scrollIntoView({
            block: "start",
            behavior: "instant"
        });
        window.scrollTo(0, 0);
        root.style.scrollBehavior = oldBehavior;
    });
});

// continue straight to the map if the second button is present
document.getElementById("continue-map")?.addEventListener("click", () => {
    document.getElementById("map-section")?.scrollIntoView({
        block: "start",
        behavior: "smooth"
    });
});


// keep the map focused on chicago
const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.stadiamaps.com/styles/stamen_watercolor.json",
    bounds: [[-87.94, 41.64], [-87.52, 42.03]],   // chicago's edges, roughly
    fitBoundsOptions: { padding: 20 },
    maxZoom: 16,
    scrollZoom: true
});

// once the whole city fits, don't let anyone zoom out past it or wander off
map.once("load", () => {
    map.setMinZoom(map.getZoom());
    map.setMaxBounds(map.getBounds());
});

map.addControl(new maplibregl.NavigationControl());


map.on("load", async () => {
    // grab the boundaries and the 2024 monthly reports
    const areas = await d3.json("data/community_areas.geojson");
    const allMonths = await d3.csv("data/community_monthly.csv", d3.autoType);
    const data2024 = allMonths.filter(d => d.year === 2024);

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    const scales = {
        birds: [0, 3, 1000, 6, 10000, 13, 50000, 23],
        species: [0, 3, 25, 7, 75, 13, 150, 23],
        checklists: [0, 3, 10, 6, 100, 13, 500, 23]
    };

    const metricLabels = {
        birds: "birds counted",
        species: "species reported",
        checklists: "checklists submitted"
    };

    const slider = document.getElementById("month-slider");
    const period = document.getElementById("map-period");
    const metricButtons = document.querySelectorAll(".metric-button");

    let selectedMonth = Number(slider.value);
    let selectedMetric = "birds";
    let openPopup = null;


    // community panel with a d3 bar chart
    let selectedCommunity = "UPTOWN";   // start somewhere interesting

    const panelTitle = document.getElementById("panel-title");
    const panelMonth = document.getElementById("panel-month");
    const statBoxes = document.querySelectorAll(".panel-stats div");


    const show = value => Number.isFinite(value) ? value.toLocaleString() : "–";
    const panelIntro = document.getElementById("panel-intro");

    // turn "NEAR SOUTH SIDE" into "Near South Side"
    const niceName = name => name.toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase());

    // the csv column behind each button
    const columns = { birds: "birds_counted", species: "species", checklists: "checklists" };

    // chart size, the svg stretches to fit the panel
    const width = 320;
    const height = 220;
    const margin = { top: 12, right: 8, bottom: 26, left: 44 };

    const chart = d3.select("#community-chart")
        .attr("viewBox", `0 0 ${width} ${height}`);

    // one slot per month along the bottom
    const x = d3.scaleBand()
        .domain(d3.range(1, 13))
        .range([margin.left, width - margin.right])
        .padding(0.2);

    // bar height, the top changes with each community
    const y = d3.scaleLinear()
        .range([height - margin.bottom, margin.top]);

    const xAxis = chart.append("g")
        .attr("transform", `translate(0, ${height - margin.bottom})`);
    const yAxis = chart.append("g")
        .attr("transform", `translate(${margin.left}, 0)`);
    const bars = chart.append("g");
    const gaps = chart.append("g");

    function drawChart() {
        const column = columns[selectedMetric];

        // all twelve months, even ones with no reports, like a pandas reindex
        const rows = d3.range(1, 13).map(month => {
            const report = data2024.find(d =>
                d.community.trim().toUpperCase() === selectedCommunity && d.month === month
            );
            const value = report ? report[column] : null;
            return { month, report, value: Number.isFinite(value) ? value : null };
        });

        y.domain([0, d3.max(rows, d => d.value) || 1]).nice();

        xAxis.call(d3.axisBottom(x).tickFormat(m => monthNames[m - 1][0]).tickSizeOuter(0));
        yAxis.call(d3.axisLeft(y).ticks(4, "~s"));

        // one bar per month that has a number, the slider's month in burgundy
        bars.selectAll("rect")
            .data(rows.filter(d => d.value !== null), d => d.month)
            .join(enter => enter.append("rect")
                .attr("y", y(0))
                .attr("height", 0))
            .attr("x", d => x(d.month))
            .attr("width", x.bandwidth())
            .attr("fill", d => d.month === selectedMonth ? "#7A2137" : "#D9C3C8")
            .transition()
            .duration(reduceMotion ? 0 : 500)
            .attr("y", d => y(d.value))
            .attr("height", d => y(0) - y(d.value));

        // a small dash where there's nothing to show, missing isn't zero
        gaps.selectAll("text")
            .data(rows.filter(d => d.value === null), d => d.month)
            .join("text")
            .attr("x", d => x(d.month) + x.bandwidth() / 2)
            .attr("y", y(0) - 4)
            .attr("text-anchor", "middle")
            .text("–");

        // the words above the chart
        const now = rows[selectedMonth - 1].report;
        const monthName = monthNames[selectedMonth - 1];

        panelTitle.textContent = niceName(selectedCommunity);
        panelMonth.textContent = now
            ? `${monthName} 2024`
            : `${monthName} 2024 · no checklists submitted`;

        document.getElementById("stat-checklists").textContent = now ? show(now.checklists) : "–";
        document.getElementById("stat-species").textContent = now ? show(now.species) : "–";
        document.getElementById("stat-birds").textContent = now ? show(now.birds_counted) : "–";

        // underline the number the chart is showing
        statBoxes.forEach(box => {
            box.classList.toggle("is-active", box.dataset.metric === selectedMetric);
        });

        chart.attr("aria-label",
            `${metricLabels[selectedMetric]} by month in ${niceName(selectedCommunity)}, 2024`);
    }

    // build community points for the chosen month and measure
    function makePoints(month, metric) {
        const reports = new Map(
            data2024
                .filter(d => d.month === month)
                .map(d => [d.community.trim().toUpperCase(), d])
        );

        return {
            type: "FeatureCollection",
            features: areas.features.flatMap(area => {
                const name = area.properties.community.trim().toUpperCase();
                const report = reports.get(name);

                if (!report) return [];

                const values = {
                    birds: report.birds_counted,
                    species: report.species,
                    checklists: report.checklists
                };

                // missing data isn't zero
                if (!Number.isFinite(values[metric])) return [];

                return [{
                    type: "Feature",
                    geometry: {
                        type: "Point",
                        coordinates: d3.geoCentroid(area)
                    },
                    properties: {
                        community: name,
                        ...values
                    }
                }];
            })
        };
    }

    // add the data to our watercolor map
    map.addSource("bird-data", {
        type: "geojson",
        data: makePoints(selectedMonth, selectedMetric)
    });

    map.addLayer({
        id: "bird-circles",
        type: "circle",
        source: "bird-data",
        paint: {
            "circle-color": "#7A2137",
            "circle-opacity": 0.85,
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 1.5,
            "circle-radius": [
                "interpolate",
                ["linear"],
                ["get", selectedMetric],
                ...scales[selectedMetric]
            ]
        }
    });

    // keep the date, circles, and active button in sync
    function updateMap() {
        const monthName = monthNames[selectedMonth - 1];

        period.textContent = `Chicago birding · ${monthName} 2024`;
        slider.setAttribute("aria-valuetext", `${monthName} 2024`);

        if (openPopup) openPopup.remove();

        map.getSource("bird-data").setData(
            makePoints(selectedMonth, selectedMetric)
        );

        map.setPaintProperty("bird-circles", "circle-radius", [
            "interpolate",
            ["linear"],
            ["get", selectedMetric],
            ...scales[selectedMetric]
        ]);

        // outline the community shown in the panel
        map.setPaintProperty("bird-circles", "circle-stroke-color",
            ["case", ["==", ["get", "community"], selectedCommunity], "#1F2A2E", "#FFFFFF"]);
        map.setPaintProperty("bird-circles", "circle-stroke-width",
            ["case", ["==", ["get", "community"], selectedCommunity], 3, 1.5]);

        drawChart();

        metricButtons.forEach(button => {
            const active = button.dataset.metric === selectedMetric;

            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    // when the month changes, redraw the circles
    slider.addEventListener("input", () => {
        selectedMonth = Number(slider.value);
        updateMap();
    });

    // when the measure changes, resize the circles
    metricButtons.forEach(button => {
        button.addEventListener("click", () => {
            selectedMetric = button.dataset.metric;
            updateMap();
        });
    });

    // clicking a circle fills the panel and shows a small popup
    map.on("click", "bird-circles", event => {
        const place = event.features[0].properties;
        const value = Number(place[selectedMetric]).toLocaleString();

        selectedCommunity = place.community;
        panelIntro.hidden = true;
        updateMap();

        openPopup = new maplibregl.Popup({ offset: 10 })
            .setLngLat(event.lngLat)
            .setText(`${niceName(place.community)} · ${value} ${metricLabels[selectedMetric]}`)
            .addTo(map);
    });

    // a pointer hand over circles so people know they can click
    map.on("mouseenter", "bird-circles", () => {
        map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "bird-circles", () => {
        map.getCanvas().style.cursor = "";
    });

    updateMap();
});

// map.on("load", async () => {
//     // load the community boundaries and monthly birding data
//     const areas = await d3.json("data/community_areas.geojson");
//     const monthly = await d3.csv("data/community_monthly.csv", d3.autoType);

//     // start with january 2024 for now, slider comes later
//     const january = monthly.filter(d => d.year === 2024 && d.month === 1);

//     // match each community area to its monthly bird counts
//     const birdData = new Map(
//         january.map(d => [d.community.trim().toUpperCase(), d])
//     );

//     // one point for each community with reports that month
//     const points = {
//         type: "FeatureCollection",
//         features: areas.features.flatMap(area => {
//             const name = area.properties.community.trim().toUpperCase();
//             const record = birdData.get(name);

//             if (!record) {
//                 return [];
//             }

//             return [{
//                 type: "Feature",
//                 geometry: {
//                     type: "Point",
//                     coordinates: d3.geoCentroid(area)
//                 },
//                 properties: {
//                     community: name,
//                     birds: record.birds_counted ?? 0,
//                     species: record.species,
//                     checklists: record.checklists
//                 }
//             }];
//         })
//     };

//     // hand the points to maplibre
//     map.addSource("bird-data", {
//         type: "geojson",
//         data: points
//     });

//     // circles sized by birds counted
//     map.addLayer({
//         id: "bird-circles",
//         type: "circle",
//         source: "bird-data",
//         paint: {
//             "circle-color": "#7A2137",
//             "circle-opacity": 0.65,
//             "circle-stroke-color": "#FFFFFF",
//             "circle-stroke-width": 1,
//             "circle-radius": [
//                 "interpolate",
//                 ["linear"],
//                 ["get", "birds"],
//                 0, 3,
//                 1000, 6,
//                 10000, 13,
//                 50000, 23
//             ]
//         }
//     });

//     // dropdown lets visitors choose what the circle sizes represent
//     const scales = {
//         birds: [0, 3, 1000, 6, 10000, 13, 50000, 23],
//         species: [0, 3, 25, 7, 75, 13, 150, 23],
//         checklists: [0, 3, 10, 6, 100, 13, 500, 23]
//     };

//     document.getElementById("metric").addEventListener("change", function () {
//         const metric = this.value;

//         map.setPaintProperty("bird-circles", "circle-radius", [
//             "interpolate",
//             ["linear"],
//             ["coalesce", ["get", metric], 0],
//             ...scales[metric]
//         ]);
//     });

//     // click a circle to read its birding totals
//     map.on("click", "bird-circles", event => {
//         const place = event.features[0].properties;

//         new maplibregl.Popup()
//             .setLngLat(event.lngLat)
//             .setText(
//                 `${place.community}: ${Number(place.birds).toLocaleString()} birds reported in January 2024`
//             )
//             .addTo(map);
//     });

//     console.log(`displayed ${points.features.length} community areas`);
// });