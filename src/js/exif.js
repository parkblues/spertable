(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var HEADER_READ_BYTES = 262144;
  var DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  function formatPhotoDate(dateOrMs) {
    if (dateOrMs === null || dateOrMs === undefined || dateOrMs === '') return '';
    var d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
    if (!Number.isFinite(d.getTime())) return '';
    return DATE_FORMATTER.format(d);
  }

  function parseExifDateString(str) {
    if (typeof str !== 'string') return null;
    var match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(str.trim());
    if (!match) return null;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var hour = Number(match[4]);
    var minute = Number(match[5]);
    var second = Number(match[6]);
    if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }
    var date = new Date(year, month - 1, day, hour, minute, second);
    return Number.isFinite(date.getTime()) ? date : null;
  }

  function readAscii(view, offset, length) {
    if (offset < 0 || length <= 0 || offset + length > view.byteLength) return '';
    var out = '';
    for (var i = 0; i < length; i += 1) {
      var code = view.getUint8(offset + i);
      if (code === 0) break;
      out += String.fromCharCode(code);
    }
    return out.trim();
  }

  function readTagValue(view, tiffStart, entryOffset, littleEndian) {
    if (entryOffset + 12 > view.byteLength) return null;
    var type = view.getUint16(entryOffset + 2, littleEndian);
    var count = view.getUint32(entryOffset + 4, littleEndian);
    var valueFieldOffset = entryOffset + 8;

    // ASCII (2)
    if (type === 2) {
      var strOffset = count <= 4
        ? valueFieldOffset
        : tiffStart + view.getUint32(valueFieldOffset, littleEndian);
      return readAscii(view, strOffset, count);
    }

    // SHORT (3)
    if (type === 3 && count >= 1) {
      var shortOffset = count <= 2
        ? valueFieldOffset
        : tiffStart + view.getUint32(valueFieldOffset, littleEndian);
      if (shortOffset + 2 > view.byteLength) return null;
      return view.getUint16(shortOffset, littleEndian);
    }

    // LONG (4)
    if (type === 4 && count >= 1) {
      var longOffset = count === 1
        ? valueFieldOffset
        : tiffStart + view.getUint32(valueFieldOffset, littleEndian);
      if (longOffset + 4 > view.byteLength) return null;
      return view.getUint32(longOffset, littleEndian);
    }

    // RATIONAL (5)
    if (type === 5 && count >= 1) {
      var ratOffset = tiffStart + view.getUint32(valueFieldOffset, littleEndian);
      if (ratOffset + 8 > view.byteLength) return null;
      var num = view.getUint32(ratOffset, littleEndian);
      var den = view.getUint32(ratOffset + 4, littleEndian);
      if (den === 0) return null;
      return { num: num, den: den, value: num / den };
    }

    return null;
  }

  function readIfdTags(view, tiffStart, ifdOffset, littleEndian, wantedTags) {
    var result = {};
    if (ifdOffset < 0 || ifdOffset + 2 > view.byteLength) return result;
    var entryCount = view.getUint16(ifdOffset, littleEndian);
    var maxEntries = Math.min(entryCount, Math.floor((view.byteLength - ifdOffset - 2) / 12));
    for (var i = 0; i < maxEntries; i += 1) {
      var entryOffset = ifdOffset + 2 + i * 12;
      var tag = view.getUint16(entryOffset, littleEndian);
      if (wantedTags[tag]) {
        result[tag] = readTagValue(view, tiffStart, entryOffset, littleEndian);
      }
    }
    return result;
  }

  function formatExposure(rat) {
    if (!rat || !Number.isFinite(rat.value) || rat.value <= 0) return '';
    if (rat.value < 1) {
      return '1/' + Math.max(1, Math.round(rat.den / rat.num)) + 's';
    }
    return Number(rat.value.toFixed(1)) + 's';
  }

  function formatFNumber(rat) {
    if (!rat || !Number.isFinite(rat.value) || rat.value <= 0) return '';
    return 'f/' + Number(rat.value.toFixed(1));
  }

  function formatFocalLength(rat) {
    if (!rat || !Number.isFinite(rat.value) || rat.value <= 0) return '';
    return Math.round(rat.value) + 'mm';
  }

  function parseTiffExif(view, tiffStart) {
    if (tiffStart < 0 || tiffStart + 8 > view.byteLength) return null;
    var endian = view.getUint16(tiffStart, false);
    var littleEndian;
    if (endian === 0x4949) {
      littleEndian = true;
    } else if (endian === 0x4D4D) {
      littleEndian = false;
    } else {
      return null;
    }

    if (view.getUint16(tiffStart + 2, littleEndian) !== 42) return null;
    var ifd0Rel = view.getUint32(tiffStart + 4, littleEndian);
    var ifd0 = readIfdTags(view, tiffStart, tiffStart + ifd0Rel, littleEndian, {
      0x010F: true, // Make
      0x0110: true, // Model
      0x0132: true, // DateTime
      0x8769: true  // ExifIFDPointer
    });

    var exifTags = {};
    if (typeof ifd0[0x8769] === 'number' && ifd0[0x8769] > 0) {
      exifTags = readIfdTags(view, tiffStart, tiffStart + ifd0[0x8769], littleEndian, {
        0x9003: true, // DateTimeOriginal
        0x9004: true, // DateTimeDigitized
        0x829A: true, // ExposureTime
        0x829D: true, // FNumber
        0x8827: true, // ISOSpeedRatings
        0x920A: true, // FocalLength
        0xA434: true  // LensModel
      });
    }

    var make = typeof ifd0[0x010F] === 'string' ? ifd0[0x010F] : '';
    var model = typeof ifd0[0x0110] === 'string' ? ifd0[0x0110] : '';
    var lens = typeof exifTags[0xA434] === 'string' ? exifTags[0xA434] : '';
    var dateRaw = exifTags[0x9003] || exifTags[0x9004] || ifd0[0x0132] || '';
    var dateTaken = parseExifDateString(dateRaw);
    var exposureTime = formatExposure(exifTags[0x829A]);
    var fNumber = formatFNumber(exifTags[0x829D]);
    var iso = typeof exifTags[0x8827] === 'number' && exifTags[0x8827] > 0 ? 'ISO ' + exifTags[0x8827] : '';
    var focalLength = formatFocalLength(exifTags[0x920A]);

    var camera = '';
    if (make && model) {
      camera = model.toLowerCase().indexOf(make.toLowerCase()) === 0 ? model : make + ' ' + model;
    } else {
      camera = model || make;
    }

    var hasCameraData = Boolean(camera || exposureTime || fNumber || iso || focalLength || lens);
    return {
      make: make,
      model: model,
      camera: camera,
      lens: lens,
      dateTaken: dateTaken,
      exposureTime: exposureTime,
      fNumber: fNumber,
      iso: iso,
      focalLength: focalLength,
      hasCameraData: hasCameraData
    };
  }

  function hasExifSignature(view, offset) {
    return offset + 6 <= view.byteLength &&
      view.getUint8(offset) === 0x45 &&     // E
      view.getUint8(offset + 1) === 0x78 && // x
      view.getUint8(offset + 2) === 0x69 && // i
      view.getUint8(offset + 3) === 0x66 && // f
      view.getUint8(offset + 4) === 0x00 &&
      view.getUint8(offset + 5) === 0x00;
  }

  function extractTiffOffset(view) {
    if (view.byteLength < 12) return -1;

    // JPEG: SOI (FF D8) -> APP1 (FF E1) containing "Exif\0\0"
    if (view.getUint8(0) === 0xFF && view.getUint8(1) === 0xD8) {
      var pos = 2;
      while (pos + 4 <= view.byteLength) {
        if (view.getUint8(pos) !== 0xFF) break;
        var marker = view.getUint8(pos + 1);
        if (marker === 0xDA || marker === 0xD9) break; // SOS or EOI
        if (marker === 0xFF) {
          pos += 1;
          continue;
        }
        var segLen = view.getUint16(pos + 2, false);
        if (segLen < 2 || pos + 2 + segLen > view.byteLength) break;
        if (marker === 0xE1 && hasExifSignature(view, pos + 4)) {
          return pos + 10;
        }
        pos += 2 + segLen;
      }
      return -1;
    }

    // PNG: 8-byte signature -> walk chunks for eXIf
    if (
      view.getUint8(0) === 0x89 &&
      view.getUint8(1) === 0x50 &&
      view.getUint8(2) === 0x4E &&
      view.getUint8(3) === 0x47
    ) {
      var pngPos = 8;
      while (pngPos + 12 <= view.byteLength) {
        var chunkLen = view.getUint32(pngPos, false);
        var chunkType = readAscii(view, pngPos + 4, 4);
        var dataStart = pngPos + 8;
        if (chunkType === 'eXIf') {
          if (dataStart + chunkLen > view.byteLength) return -1;
          return hasExifSignature(view, dataStart) ? dataStart + 6 : dataStart;
        }
        if (chunkType === 'IEND') break;
        pngPos = dataStart + chunkLen + 4;
      }
      return -1;
    }

    // WebP: RIFF....WEBP -> walk chunks for EXIF
    if (readAscii(view, 0, 4) === 'RIFF' && readAscii(view, 8, 4) === 'WEBP') {
      var wpPos = 12;
      while (wpPos + 8 <= view.byteLength) {
        var riffType = readAscii(view, wpPos, 4);
        var riffSize = view.getUint32(wpPos + 4, true);
        var riffData = wpPos + 8;
        if (riffType === 'EXIF') {
          if (riffData + riffSize > view.byteLength) return -1;
          return hasExifSignature(view, riffData) ? riffData + 6 : riffData;
        }
        wpPos = riffData + riffSize + (riffSize % 2);
      }
      return -1;
    }

    return -1;
  }

  async function parseExifFromBlob(blob) {
    if (!blob || typeof blob.slice !== 'function') return null;
    try {
      var slice = blob.slice(0, HEADER_READ_BYTES);
      var buffer = await slice.arrayBuffer();
      var view = new DataView(buffer);
      var tiffStart = extractTiffOffset(view);
      if (tiffStart < 0) return null;
      return parseTiffExif(view, tiffStart);
    } catch (e) {
      return null;
    }
  }

  function buildMetaSummary(parsed, mtimeMs) {
    var dateText = parsed && parsed.dateTaken
      ? formatPhotoDate(parsed.dateTaken)
      : formatPhotoDate(mtimeMs);
    var dateLabel = parsed && parsed.dateTaken ? 'Taken: ' + dateText : 'Modified: ' + dateText;
    var cameraText = parsed && parsed.camera ? parsed.camera : '';
    var lensText = parsed && parsed.lens ? parsed.lens : '';
    var exposureItems = [];
    if (parsed) {
      if (parsed.focalLength) exposureItems.push(parsed.focalLength);
      if (parsed.fNumber) exposureItems.push(parsed.fNumber);
      if (parsed.exposureTime) exposureItems.push(parsed.exposureTime);
      if (parsed.iso) exposureItems.push(parsed.iso);
    }
    var exposureText = exposureItems.join(' \u00B7 ');

    var summaryParts = [];
    if (dateText) summaryParts.push(dateText);
    if (cameraText) summaryParts.push(cameraText);
    if (exposureText) summaryParts.push(exposureText);
    if (!cameraText && !exposureText) summaryParts.push('No camera data');

    var tooltipParts = [];
    if (dateText) tooltipParts.push(dateLabel);
    if (cameraText) tooltipParts.push('Camera: ' + cameraText);
    if (lensText) tooltipParts.push('Lens: ' + lensText);
    if (exposureText) tooltipParts.push(exposureText);
    if (!cameraText && !exposureText) tooltipParts.push('No EXIF camera data in this file');

    return {
      dateText: dateText,
      cameraText: cameraText,
      exposureText: exposureText,
      summaryLine: summaryParts.join(' | '),
      tooltipText: tooltipParts.join(' | '),
      hasExif: Boolean(parsed && (parsed.hasCameraData || parsed.dateTaken))
    };
  }

  async function readPhotoMetadata(photo) {
    if (!photo) return null;
    if (photo.meta) return photo.meta;
    var parsed = await parseExifFromBlob(photo.file);
    photo.meta = buildMetaSummary(parsed, photo.mtimeMs);
    return photo.meta;
  }

  S.Exif = {
    formatPhotoDate: formatPhotoDate,
    parseExifDateString: parseExifDateString,
    parseExifFromBlob: parseExifFromBlob,
    buildMetaSummary: buildMetaSummary,
    readPhotoMetadata: readPhotoMetadata
  };
})();
