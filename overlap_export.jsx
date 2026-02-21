#target illustrator

(function () {

    if (app.documents.length === 0) {
        alert("No active document.");
        return;
    }

    var doc = app.activeDocument;

    // ===== SETTINGS =====
    var tolerance = 5; // points
    var exportResolution = 300; // ppi
    var padding = 3; // 001 format

    // Get document base name (without extension)
    var docName = doc.name.replace(/\.[^\.]+$/, "");
    docName = docName.replace(/[^\w\-]/g, "_"); // sanitize filename

    var items = doc.pageItems;
    var processed = [];
    var groups = [];

    function overlaps(a, b, tol) {
        var ab = a.geometricBounds;
        var bb = b.geometricBounds;

        return !(
            ab[2] + tol < bb[0] ||
            ab[0] - tol > bb[2] ||
            ab[1] - tol < bb[3] ||
            ab[3] + tol > bb[1]
        );
    }

    function pad(num, size) {
        var s = num + "";
        while (s.length < size) s = "0" + s;
        return s;
    }

    function contains(arr, value) {
        for (var idx = 0; idx < arr.length; idx++) {
            if (arr[idx] === value) return true;
        }
        return false;
    }

    // ===== DETECT OVERLAPS =====

    for (var i = 0; i < items.length; i++) {

        if (contains(processed, i)) continue;

        var groupSet = [items[i]];
        processed.push(i);

        for (var j = i + 1; j < items.length; j++) {
            if (contains(processed, j)) continue;

            if (overlaps(items[i], items[j], tolerance)) {
                groupSet.push(items[j]);
                processed.push(j);
            }
        }

        groups.push(groupSet);
    }

    // ===== CREATE GROUPS + ARTBOARDS =====

    for (var g = 0; g < groups.length; g++) {

        var newGroup = doc.groupItems.add();

        for (var k = 0; k < groups[g].length; k++) {
            groups[g][k].move(newGroup, ElementPlacement.PLACEATEND);
        }

        var bounds = newGroup.geometricBounds;

        var abRect = [
            bounds[0] - 20,
            bounds[1] + 20,
            bounds[2] + 20,
            bounds[3] - 20
        ];

        var artboard = doc.artboards.add(abRect);

        var sequence = pad(g + 1, padding);
        var name = docName + "_" + sequence;

        artboard.name = name;

        // ===== EXPORT PNG =====

        var exportOptions = new ExportOptionsPNG24();
        exportOptions.antiAliasing = true;
        exportOptions.transparency = true;
        exportOptions.horizontalScale = exportResolution / 72 * 100;
        exportOptions.verticalScale = exportResolution / 72 * 100;

        var file = new File(doc.path + "/" + name + ".png");

        doc.artboards.setActiveArtboardIndex(doc.artboards.length - 1);
        doc.exportFile(file, ExportType.PNG24, exportOptions);
    }

    alert("Overlap detection + export complete.");

})();
