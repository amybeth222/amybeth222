// Group Overlapping Vectors & Export Artboards as PNG
// Adobe Illustrator ExtendScript (ES3)
//
// Usage: File > Scripts > Other Script... > select this file

// ── Configuration ──────────────────────────────────────────
var PADDING = 10;            // points of padding around each artboard
var OVERLAP_TOLERANCE = 2;   // extra points for overlap detection
var PNG_SCALE = 100;         // export scale percentage
var ARTBOARD_PREFIX = "00_"; // prefix for artboard names

// ── Utilities ──────────────────────────────────────────────

function padNumber(num, digits) {
    var s = String(num);
    while (s.length < digits) {
        s = "0" + s;
    }
    return s;
}

function expandBounds(b, pad) {
    return [b[0] - pad, b[1] + pad, b[2] + pad, b[3] - pad];
}

function boundsOverlap(a, b) {
    if (a[0] >= b[2]) return false;
    if (a[2] <= b[0]) return false;
    if (a[3] >= b[1]) return false;
    if (a[1] <= b[3]) return false;
    return true;
}

// ── Union-Find ─────────────────────────────────────────────

var ufParent = [];
var ufRank = [];

function ufInit(size) {
    ufParent = [];
    ufRank = [];
    for (var i = 0; i < size; i++) {
        ufParent[i] = i;
        ufRank[i] = 0;
    }
}

function ufFind(x) {
    var root = x;
    while (ufParent[root] !== root) {
        root = ufParent[root];
    }
    while (ufParent[x] !== root) {
        var next = ufParent[x];
        ufParent[x] = root;
        x = next;
    }
    return root;
}

function ufUnion(a, b) {
    var rootA = ufFind(a);
    var rootB = ufFind(b);
    if (rootA === rootB) return;
    if (ufRank[rootA] < ufRank[rootB]) {
        ufParent[rootA] = rootB;
    } else if (ufRank[rootA] > ufRank[rootB]) {
        ufParent[rootB] = rootA;
    } else {
        ufParent[rootB] = rootA;
        ufRank[rootA]++;
    }
}

// ── Main ───────────────────────────────────────────────────

function main() {
    if (app.documents.length === 0) {
        alert("No document open. Please open a document first.");
        return;
    }

    var doc = app.activeDocument;

    // Phase 1: Collect all top-level page items and their bounds
    var itemRefs = [];
    var bounds = [];

    for (var i = 0; i < doc.pageItems.length; i++) {
        var item = doc.pageItems[i];
        if (item.locked || item.hidden) continue;
        if (item.typename === "PathItem" && item.guides) continue;
        itemRefs.push(item);
        bounds.push(item.geometricBounds);
    }

    if (itemRefs.length === 0) {
        alert("No unlocked, visible items found in the document.");
        return;
    }

    // Phase 2: Cluster overlapping items using Union-Find
    var m = itemRefs.length;
    ufInit(m);

    for (var i = 0; i < m; i++) {
        var bi = expandBounds(bounds[i], OVERLAP_TOLERANCE);
        for (var j = i + 1; j < m; j++) {
            var bj = expandBounds(bounds[j], OVERLAP_TOLERANCE);
            if (boundsOverlap(bi, bj)) {
                ufUnion(i, j);
            }
        }
    }

    // Extract clusters: root index -> array of item indices
    var clusterMap = {};
    for (var i = 0; i < m; i++) {
        var root = ufFind(i);
        if (!clusterMap[root]) {
            clusterMap[root] = [];
        }
        clusterMap[root].push(i);
    }

    var clusterList = [];
    for (var key in clusterMap) {
        if (clusterMap.hasOwnProperty(key)) {
            clusterList.push(clusterMap[key]);
        }
    }

    // Sort clusters: top-to-bottom rows, left-to-right within rows
    var ROW_TOLERANCE = 50;
    clusterList.sort(function (a, b) {
        var ax = 0, ay = 0, bx = 0, by = 0;
        for (var i = 0; i < a.length; i++) {
            var ab = bounds[a[i]];
            ax += (ab[0] + ab[2]) / 2;
            ay += (ab[1] + ab[3]) / 2;
        }
        ax /= a.length;
        ay /= a.length;
        for (var i = 0; i < b.length; i++) {
            var bb = bounds[b[i]];
            bx += (bb[0] + bb[2]) / 2;
            by += (bb[1] + bb[3]) / 2;
        }
        bx /= b.length;
        by /= b.length;
        if (Math.abs(ay - by) > ROW_TOLERANCE) {
            return by - ay;
        }
        return ax - bx;
    });

    // Phase 3: Create groups and artboards
    // Remove extra artboards first (keep one)
    while (doc.artboards.length > 1) {
        doc.artboards.remove(doc.artboards.length - 1);
    }

    for (var c = 0; c < clusterList.length; c++) {
        var cluster = clusterList[c];

        // Create group and move items into it (backwards to preserve z-order)
        var group = doc.groupItems.add();
        var clusterItems = [];
        for (var i = 0; i < cluster.length; i++) {
            clusterItems.push(itemRefs[cluster[i]]);
        }
        for (var i = clusterItems.length - 1; i >= 0; i--) {
            clusterItems[i].moveToEnd(group);
        }

        // Calculate artboard rect from the group bounds + padding
        var gb = group.geometricBounds;
        var abRect = [
            gb[0] - PADDING,
            gb[1] + PADDING,
            gb[2] + PADDING,
            gb[3] - PADDING
        ];

        var abName = ARTBOARD_PREFIX + padNumber(c + 1, 2);

        if (c === 0) {
            doc.artboards[0].artboardRect = abRect;
            doc.artboards[0].name = abName;
        } else {
            var newAb = doc.artboards.add(abRect);
            newAb.name = abName;
        }
    }

    alert("Created " + clusterList.length + " group(s) and artboard(s).\nReady to export PNGs.");

    // Phase 4: Export each artboard as PNG
    var outputFolder = Folder.selectDialog("Select output folder for PNG export");
    if (!outputFolder) {
        alert("Export cancelled. Groups and artboards were still created.");
        return;
    }

    for (var i = 0; i < doc.artboards.length; i++) {
        doc.artboards.setActiveArtboardIndex(i);

        var abName = doc.artboards[i].name;
        var filePath = outputFolder.fsName + "/" + abName;

        var opts = new ExportOptionsPNG24();
        opts.artBoardClipping = true;
        opts.antiAliasing = true;
        opts.transparency = true;
        opts.horizontalScale = PNG_SCALE;
        opts.verticalScale = PNG_SCALE;

        doc.exportFile(new File(filePath), ExportType.PNG24, opts);
    }

    alert("Exported " + doc.artboards.length + " PNG file(s) to:\n" + outputFolder.fsName);
}

try {
    main();
} catch (e) {
    alert("Error: " + e.message + "\nLine: " + e.line);
}
