var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/qrcode.js
var qrcode = function() {
  var qrcode2 = /* @__PURE__ */ __name(function(typeNumber, errorCorrectionLevel) {
    var PAD0 = 236;
    var PAD1 = 17;
    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];
    var _this = {};
    var makeImpl = /* @__PURE__ */ __name(function(test, maskPattern) {
      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);
      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);
      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }
      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }
      mapData(_dataCache, maskPattern);
    }, "makeImpl");
    var setupPositionProbePattern = /* @__PURE__ */ __name(function(row, col) {
      for (var r = -1; r <= 7; r += 1) {
        if (row + r <= -1 || _moduleCount <= row + r)
          continue;
        for (var c = -1; c <= 7; c += 1) {
          if (col + c <= -1 || _moduleCount <= col + c)
            continue;
          if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    }, "setupPositionProbePattern");
    var getBestMaskPattern = /* @__PURE__ */ __name(function() {
      var minLostPoint = 0;
      var pattern = 0;
      for (var i = 0; i < 8; i += 1) {
        makeImpl(true, i);
        var lostPoint = QRUtil.getLostPoint(_this);
        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }
      return pattern;
    }, "getBestMaskPattern");
    var setupTimingPattern = /* @__PURE__ */ __name(function() {
      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = r % 2 == 0;
      }
      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = c % 2 == 0;
      }
    }, "setupTimingPattern");
    var setupPositionAdjustPattern = /* @__PURE__ */ __name(function() {
      var pos = QRUtil.getPatternPosition(_typeNumber);
      for (var i = 0; i < pos.length; i += 1) {
        for (var j = 0; j < pos.length; j += 1) {
          var row = pos[i];
          var col = pos[j];
          if (_modules[row][col] != null) {
            continue;
          }
          for (var r = -2; r <= 2; r += 1) {
            for (var c = -2; c <= 2; c += 1) {
              if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    }, "setupPositionAdjustPattern");
    var setupTypeNumber = /* @__PURE__ */ __name(function(test) {
      var bits = QRUtil.getBCHTypeNumber(_typeNumber);
      for (var i = 0; i < 18; i += 1) {
        var mod = !test && (bits >> i & 1) == 1;
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }
      for (var i = 0; i < 18; i += 1) {
        var mod = !test && (bits >> i & 1) == 1;
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    }, "setupTypeNumber");
    var setupTypeInfo = /* @__PURE__ */ __name(function(test, maskPattern) {
      var data = _errorCorrectionLevel << 3 | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);
      for (var i = 0; i < 15; i += 1) {
        var mod = !test && (bits >> i & 1) == 1;
        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }
      for (var i = 0; i < 15; i += 1) {
        var mod = !test && (bits >> i & 1) == 1;
        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }
      _modules[_moduleCount - 8][8] = !test;
    }, "setupTypeInfo");
    var mapData = /* @__PURE__ */ __name(function(data, maskPattern) {
      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);
      for (var col = _moduleCount - 1; col > 0; col -= 2) {
        if (col == 6)
          col -= 1;
        while (true) {
          for (var c = 0; c < 2; c += 1) {
            if (_modules[row][col - c] == null) {
              var dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) == 1;
              }
              var mask = maskFunc(row, col - c);
              if (mask) {
                dark = !dark;
              }
              _modules[row][col - c] = dark;
              bitIndex -= 1;
              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    }, "mapData");
    var createBytes = /* @__PURE__ */ __name(function(buffer, rsBlocks) {
      var offset = 0;
      var maxDcCount = 0;
      var maxEcCount = 0;
      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);
      for (var r = 0; r < rsBlocks.length; r += 1) {
        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;
        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);
        dcdata[r] = new Array(dcCount);
        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;
        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
        }
      }
      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }
      var data = new Array(totalCodeCount);
      var index = 0;
      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }
      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }
      return data;
    }, "createBytes");
    var createData = /* @__PURE__ */ __name(function(typeNumber2, errorCorrectionLevel2, dataList) {
      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
      var buffer = qrBitBuffer();
      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
        data.write(buffer);
      }
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }
      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
      }
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }
      while (true) {
        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);
        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }
      return createBytes(buffer, rsBlocks);
    }, "createData");
    _this.addData = function(data, mode) {
      mode = mode || "Byte";
      var newData = null;
      switch (mode) {
        case "Numeric":
          newData = qrNumber(data);
          break;
        case "Alphanumeric":
          newData = qrAlphaNum(data);
          break;
        case "Byte":
          newData = qr8BitByte(data);
          break;
        case "Kanji":
          newData = qrKanji(data);
          break;
        default:
          throw "mode:" + mode;
      }
      _dataList.push(newData);
      _dataCache = null;
    };
    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + "," + col;
      }
      return _modules[row][col];
    };
    _this.getModuleCount = function() {
      return _moduleCount;
    };
    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber2 = 1;
        for (; typeNumber2 < 40; typeNumber2++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
          var buffer = qrBitBuffer();
          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
            data.write(buffer);
          }
          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }
          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }
        _typeNumber = typeNumber2;
      }
      makeImpl(false, getBestMaskPattern());
    };
    _this.createTableTag = function(cellSize, margin) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      var qrHtml = "";
      qrHtml += '<table style="';
      qrHtml += " border-width: 0px; border-style: none;";
      qrHtml += " border-collapse: collapse;";
      qrHtml += " padding: 0px; margin: " + margin + "px;";
      qrHtml += '">';
      qrHtml += "<tbody>";
      for (var r = 0; r < _this.getModuleCount(); r += 1) {
        qrHtml += "<tr>";
        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += " border-width: 0px; border-style: none;";
          qrHtml += " border-collapse: collapse;";
          qrHtml += " padding: 0px; margin: 0px;";
          qrHtml += " width: " + cellSize + "px;";
          qrHtml += " height: " + cellSize + "px;";
          qrHtml += " background-color: ";
          qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
          qrHtml += ";";
          qrHtml += '"/>';
        }
        qrHtml += "</tr>";
      }
      qrHtml += "</tbody>";
      qrHtml += "</table>";
      return qrHtml;
    };
    _this.createSvgTag = function(cellSize, margin, alt, title) {
      var opts = {};
      if (typeof arguments[0] == "object") {
        opts = arguments[0];
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      alt = typeof alt === "string" ? { text: alt } : alt || {};
      alt.text = alt.text || null;
      alt.id = alt.text ? alt.id || "qrcode-description" : null;
      title = typeof title === "string" ? { text: title } : title || {};
      title.text = title.text || null;
      title.id = title.text ? title.id || "qrcode-title" : null;
      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg = "", rect;
      rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
      qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
      qrSvg += ">";
      qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
      qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';
      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c)) {
            mc = c * cellSize + margin;
            qrSvg += "M" + mc + "," + mr + rect;
          }
        }
      }
      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += "</svg>";
      return qrSvg;
    };
    _this.createDataURL = function(cellSize, margin) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;
      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor((x - min) / cellSize);
          var r = Math.floor((y - min) / cellSize);
          return _this.isDark(r, c) ? 0 : 1;
        } else {
          return 1;
        }
      });
    };
    _this.createImgTag = function(cellSize, margin, alt) {
      cellSize = cellSize || 2;
      margin = typeof margin == "undefined" ? cellSize * 4 : margin;
      var size = _this.getModuleCount() * cellSize + margin * 2;
      var img = "";
      img += "<img";
      img += ' src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += ' width="';
      img += size;
      img += '"';
      img += ' height="';
      img += size;
      img += '"';
      if (alt) {
        img += ' alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += "/>";
      return img;
    };
    var escapeXml = /* @__PURE__ */ __name(function(s) {
      var escaped = "";
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch (c) {
          case "<":
            escaped += "&lt;";
            break;
          case ">":
            escaped += "&gt;";
            break;
          case "&":
            escaped += "&amp;";
            break;
          case '"':
            escaped += "&quot;";
            break;
          default:
            escaped += c;
            break;
        }
      }
      return escaped;
    }, "escapeXml");
    var _createHalfASCII = /* @__PURE__ */ __name(function(margin) {
      var cellSize = 1;
      margin = typeof margin == "undefined" ? cellSize * 2 : margin;
      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;
      var y, x, r1, r2, p;
      var blocks = {
        "\u2588\u2588": "\u2588",
        "\u2588 ": "\u2580",
        " \u2588": "\u2584",
        "  ": " "
      };
      var blocksLastLineNoMargin = {
        "\u2588\u2588": "\u2580",
        "\u2588 ": "\u2580",
        " \u2588": " ",
        "  ": " "
      };
      var ascii = "";
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = "\u2588";
          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = " ";
          }
          if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += " ";
          } else {
            p += "\u2588";
          }
          ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
        }
        ascii += "\n";
      }
      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("\u2580");
      }
      return ascii.substring(0, ascii.length - 1);
    }, "_createHalfASCII");
    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;
      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }
      cellSize -= 1;
      margin = typeof margin == "undefined" ? cellSize * 2 : margin;
      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;
      var y, x, r, p;
      var white = Array(cellSize + 1).join("\u2588\u2588");
      var black = Array(cellSize + 1).join("  ");
      var ascii = "";
      var line = "";
      for (y = 0; y < size; y += 1) {
        r = Math.floor((y - min) / cellSize);
        line = "";
        for (x = 0; x < size; x += 1) {
          p = 1;
          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }
          line += p ? white : black;
        }
        for (r = 0; r < cellSize; r += 1) {
          ascii += line + "\n";
        }
      }
      return ascii.substring(0, ascii.length - 1);
    };
    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? "black" : "white";
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    };
    return _this;
  }, "qrcode");
  qrcode2.stringToBytesFuncs = {
    "default": function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 255);
      }
      return bytes;
    }
  };
  qrcode2.stringToBytes = qrcode2.stringToBytesFuncs["default"];
  qrcode2.createStringToBytes = function(unicodeData, numChars) {
    var unicodeMap = function() {
      var bin = base64DecodeInputStream(unicodeData);
      var read = /* @__PURE__ */ __name(function() {
        var b = bin.read();
        if (b == -1)
          throw "eof";
        return b;
      }, "read");
      var count = 0;
      var unicodeMap2 = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1)
          break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode(b0 << 8 | b1);
        var v = b2 << 8 | b3;
        unicodeMap2[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + " != " + numChars;
      }
      return unicodeMap2;
    }();
    var unknownChar = "?".charCodeAt(0);
    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == "number") {
            if ((b & 255) == b) {
              bytes.push(b);
            } else {
              bytes.push(b >>> 8);
              bytes.push(b & 255);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };
  var QRMode = {
    MODE_NUMBER: 1 << 0,
    MODE_ALPHA_NUM: 1 << 1,
    MODE_8BIT_BYTE: 1 << 2,
    MODE_KANJI: 1 << 3
  };
  var QRErrorCorrectionLevel = {
    L: 1,
    M: 0,
    Q: 3,
    H: 2
  };
  var QRMaskPattern = {
    PATTERN000: 0,
    PATTERN001: 1,
    PATTERN010: 2,
    PATTERN011: 3,
    PATTERN100: 4,
    PATTERN101: 5,
    PATTERN110: 6,
    PATTERN111: 7
  };
  var QRUtil = function() {
    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
    var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    var _this = {};
    var getBCHDigit = /* @__PURE__ */ __name(function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    }, "getBCHDigit");
    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
      }
      return (data << 10 | d) ^ G15_MASK;
    };
    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
      }
      return data << 12 | d;
    };
    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };
    _this.getMaskFunction = function(maskPattern) {
      switch (maskPattern) {
        case QRMaskPattern.PATTERN000:
          return function(i, j) {
            return (i + j) % 2 == 0;
          };
        case QRMaskPattern.PATTERN001:
          return function(i, j) {
            return i % 2 == 0;
          };
        case QRMaskPattern.PATTERN010:
          return function(i, j) {
            return j % 3 == 0;
          };
        case QRMaskPattern.PATTERN011:
          return function(i, j) {
            return (i + j) % 3 == 0;
          };
        case QRMaskPattern.PATTERN100:
          return function(i, j) {
            return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
          };
        case QRMaskPattern.PATTERN101:
          return function(i, j) {
            return i * j % 2 + i * j % 3 == 0;
          };
        case QRMaskPattern.PATTERN110:
          return function(i, j) {
            return (i * j % 2 + i * j % 3) % 2 == 0;
          };
        case QRMaskPattern.PATTERN111:
          return function(i, j) {
            return (i * j % 3 + (i + j) % 2) % 2 == 0;
          };
        default:
          throw "bad maskPattern:" + maskPattern;
      }
    };
    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
      }
      return a;
    };
    _this.getLengthInBits = function(mode, type) {
      if (1 <= type && type < 10) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 10;
          case QRMode.MODE_ALPHA_NUM:
            return 9;
          case QRMode.MODE_8BIT_BYTE:
            return 8;
          case QRMode.MODE_KANJI:
            return 8;
          default:
            throw "mode:" + mode;
        }
      } else if (type < 27) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 12;
          case QRMode.MODE_ALPHA_NUM:
            return 11;
          case QRMode.MODE_8BIT_BYTE:
            return 16;
          case QRMode.MODE_KANJI:
            return 10;
          default:
            throw "mode:" + mode;
        }
      } else if (type < 41) {
        switch (mode) {
          case QRMode.MODE_NUMBER:
            return 14;
          case QRMode.MODE_ALPHA_NUM:
            return 13;
          case QRMode.MODE_8BIT_BYTE:
            return 16;
          case QRMode.MODE_KANJI:
            return 12;
          default:
            throw "mode:" + mode;
        }
      } else {
        throw "type:" + type;
      }
    };
    _this.getLostPoint = function(qrcode3) {
      var moduleCount = qrcode3.getModuleCount();
      var lostPoint = 0;
      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {
          var sameCount = 0;
          var dark = qrcode3.isDark(row, col);
          for (var r = -1; r <= 1; r += 1) {
            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }
            for (var c = -1; c <= 1; c += 1) {
              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }
              if (r == 0 && c == 0) {
                continue;
              }
              if (dark == qrcode3.isDark(row + r, col + c)) {
                sameCount += 1;
              }
            }
          }
          if (sameCount > 5) {
            lostPoint += 3 + sameCount - 5;
          }
        }
      }
      ;
      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode3.isDark(row, col))
            count += 1;
          if (qrcode3.isDark(row + 1, col))
            count += 1;
          if (qrcode3.isDark(row, col + 1))
            count += 1;
          if (qrcode3.isDark(row + 1, col + 1))
            count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }
      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode3.isDark(row, col) && !qrcode3.isDark(row, col + 1) && qrcode3.isDark(row, col + 2) && qrcode3.isDark(row, col + 3) && qrcode3.isDark(row, col + 4) && !qrcode3.isDark(row, col + 5) && qrcode3.isDark(row, col + 6)) {
            lostPoint += 40;
          }
        }
      }
      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode3.isDark(row, col) && !qrcode3.isDark(row + 1, col) && qrcode3.isDark(row + 2, col) && qrcode3.isDark(row + 3, col) && qrcode3.isDark(row + 4, col) && !qrcode3.isDark(row + 5, col) && qrcode3.isDark(row + 6, col)) {
            lostPoint += 40;
          }
        }
      }
      var darkCount = 0;
      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode3.isDark(row, col)) {
            darkCount += 1;
          }
        }
      }
      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;
      return lostPoint;
    };
    return _this;
  }();
  var QRMath = function() {
    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i]] = i;
    }
    var _this = {};
    _this.glog = function(n) {
      if (n < 1) {
        throw "glog(" + n + ")";
      }
      return LOG_TABLE[n];
    };
    _this.gexp = function(n) {
      while (n < 0) {
        n += 255;
      }
      while (n >= 256) {
        n -= 255;
      }
      return EXP_TABLE[n];
    };
    return _this;
  }();
  function qrPolynomial(num, shift) {
    if (typeof num.length == "undefined") {
      throw num.length + "/" + shift;
    }
    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num2 = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num2[i] = num[i + offset];
      }
      return _num2;
    }();
    var _this = {};
    _this.getAt = function(index) {
      return _num[index];
    };
    _this.getLength = function() {
      return _num.length;
    };
    _this.multiply = function(e) {
      var num2 = new Array(_this.getLength() + e.getLength() - 1);
      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
        }
      }
      return qrPolynomial(num2, 0);
    };
    _this.mod = function(e) {
      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }
      var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
      var num2 = new Array(_this.getLength());
      for (var i = 0; i < _this.getLength(); i += 1) {
        num2[i] = _this.getAt(i);
      }
      for (var i = 0; i < e.getLength(); i += 1) {
        num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
      }
      return qrPolynomial(num2, 0).mod(e);
    };
    return _this;
  }
  __name(qrPolynomial, "qrPolynomial");
  ;
  var QRRSBlock = function() {
    var RS_BLOCK_TABLE = [
      // L
      // M
      // Q
      // H
      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],
      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],
      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],
      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],
      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],
      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],
      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],
      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],
      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],
      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],
      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],
      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],
      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],
      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],
      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],
      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],
      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],
      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],
      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],
      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],
      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],
      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],
      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],
      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],
      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],
      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],
      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],
      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],
      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],
      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],
      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],
      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],
      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],
      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],
      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],
      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],
      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],
      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],
      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],
      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];
    var qrRSBlock = /* @__PURE__ */ __name(function(totalCount, dataCount) {
      var _this2 = {};
      _this2.totalCount = totalCount;
      _this2.dataCount = dataCount;
      return _this2;
    }, "qrRSBlock");
    var _this = {};
    var getRsBlockTable = /* @__PURE__ */ __name(function(typeNumber, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case QRErrorCorrectionLevel.L:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
        case QRErrorCorrectionLevel.M:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
        case QRErrorCorrectionLevel.Q:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
        case QRErrorCorrectionLevel.H:
          return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
        default:
          return void 0;
      }
    }, "getRsBlockTable");
    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
      if (typeof rsBlock == "undefined") {
        throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
      }
      var length = rsBlock.length / 3;
      var list = [];
      for (var i = 0; i < length; i += 1) {
        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];
        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount));
        }
      }
      return list;
    };
    return _this;
  }();
  var qrBitBuffer = /* @__PURE__ */ __name(function() {
    var _buffer = [];
    var _length = 0;
    var _this = {};
    _this.getBuffer = function() {
      return _buffer;
    };
    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
    };
    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit((num >>> length - i - 1 & 1) == 1);
      }
    };
    _this.getLengthInBits = function() {
      return _length;
    };
    _this.putBit = function(bit) {
      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }
      if (bit) {
        _buffer[bufIndex] |= 128 >>> _length % 8;
      }
      _length += 1;
    };
    return _this;
  }, "qrBitBuffer");
  var qrNumber = /* @__PURE__ */ __name(function(data) {
    var _mode = QRMode.MODE_NUMBER;
    var _data = data;
    var _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _data.length;
    };
    _this.write = function(buffer) {
      var data2 = _data;
      var i = 0;
      while (i + 2 < data2.length) {
        buffer.put(strToNum(data2.substring(i, i + 3)), 10);
        i += 3;
      }
      if (i < data2.length) {
        if (data2.length - i == 1) {
          buffer.put(strToNum(data2.substring(i, i + 1)), 4);
        } else if (data2.length - i == 2) {
          buffer.put(strToNum(data2.substring(i, i + 2)), 7);
        }
      }
    };
    var strToNum = /* @__PURE__ */ __name(function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i));
      }
      return num;
    }, "strToNum");
    var chatToNum = /* @__PURE__ */ __name(function(c) {
      if ("0" <= c && c <= "9") {
        return c.charCodeAt(0) - "0".charCodeAt(0);
      }
      throw "illegal char :" + c;
    }, "chatToNum");
    return _this;
  }, "qrNumber");
  var qrAlphaNum = /* @__PURE__ */ __name(function(data) {
    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;
    var _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _data.length;
    };
    _this.write = function(buffer) {
      var s = _data;
      var i = 0;
      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
          11
        );
        i += 2;
      }
      if (i < s.length) {
        buffer.put(getCode(s.charAt(i)), 6);
      }
    };
    var getCode = /* @__PURE__ */ __name(function(c) {
      if ("0" <= c && c <= "9") {
        return c.charCodeAt(0) - "0".charCodeAt(0);
      } else if ("A" <= c && c <= "Z") {
        return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
      } else {
        switch (c) {
          case " ":
            return 36;
          case "$":
            return 37;
          case "%":
            return 38;
          case "*":
            return 39;
          case "+":
            return 40;
          case "-":
            return 41;
          case ".":
            return 42;
          case "/":
            return 43;
          case ":":
            return 44;
          default:
            throw "illegal char :" + c;
        }
      }
    }, "getCode");
    return _this;
  }, "qrAlphaNum");
  var qr8BitByte = /* @__PURE__ */ __name(function(data) {
    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode2.stringToBytes(data);
    var _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return _bytes.length;
    };
    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };
    return _this;
  }, "qr8BitByte");
  var qrKanji = /* @__PURE__ */ __name(function(data) {
    var _mode = QRMode.MODE_KANJI;
    var _data = data;
    var stringToBytes = qrcode2.stringToBytesFuncs["SJIS"];
    if (!stringToBytes) {
      throw "sjis not supported.";
    }
    !function(c, code) {
      var test = stringToBytes(c);
      if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
        throw "sjis not supported.";
      }
    }("\u53CB", 38726);
    var _bytes = stringToBytes(data);
    var _this = {};
    _this.getMode = function() {
      return _mode;
    };
    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };
    _this.write = function(buffer) {
      var data2 = _bytes;
      var i = 0;
      while (i + 1 < data2.length) {
        var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
        if (33088 <= c && c <= 40956) {
          c -= 33088;
        } else if (57408 <= c && c <= 60351) {
          c -= 49472;
        } else {
          throw "illegal char at " + (i + 1) + "/" + c;
        }
        c = (c >>> 8 & 255) * 192 + (c & 255);
        buffer.put(c, 13);
        i += 2;
      }
      if (i < data2.length) {
        throw "illegal char at " + (i + 1);
      }
    };
    return _this;
  }, "qrKanji");
  var byteArrayOutputStream = /* @__PURE__ */ __name(function() {
    var _bytes = [];
    var _this = {};
    _this.writeByte = function(b) {
      _bytes.push(b & 255);
    };
    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };
    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };
    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i));
      }
    };
    _this.toByteArray = function() {
      return _bytes;
    };
    _this.toString = function() {
      var s = "";
      s += "[";
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ",";
        }
        s += _bytes[i];
      }
      s += "]";
      return s;
    };
    return _this;
  }, "byteArrayOutputStream");
  var base64EncodeOutputStream = /* @__PURE__ */ __name(function() {
    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = "";
    var _this = {};
    var writeEncoded = /* @__PURE__ */ __name(function(b) {
      _base64 += String.fromCharCode(encode(b & 63));
    }, "writeEncoded");
    var encode = /* @__PURE__ */ __name(function(n) {
      if (n < 0) {
      } else if (n < 26) {
        return 65 + n;
      } else if (n < 52) {
        return 97 + (n - 26);
      } else if (n < 62) {
        return 48 + (n - 52);
      } else if (n == 62) {
        return 43;
      } else if (n == 63) {
        return 47;
      }
      throw "n:" + n;
    }, "encode");
    _this.writeByte = function(n) {
      _buffer = _buffer << 8 | n & 255;
      _buflen += 8;
      _length += 1;
      while (_buflen >= 6) {
        writeEncoded(_buffer >>> _buflen - 6);
        _buflen -= 6;
      }
    };
    _this.flush = function() {
      if (_buflen > 0) {
        writeEncoded(_buffer << 6 - _buflen);
        _buffer = 0;
        _buflen = 0;
      }
      if (_length % 3 != 0) {
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += "=";
        }
      }
    };
    _this.toString = function() {
      return _base64;
    };
    return _this;
  }, "base64EncodeOutputStream");
  var base64DecodeInputStream = /* @__PURE__ */ __name(function(str) {
    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;
    var _this = {};
    _this.read = function() {
      while (_buflen < 8) {
        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw "unexpected end of file./" + _buflen;
        }
        var c = _str.charAt(_pos);
        _pos += 1;
        if (c == "=") {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/)) {
          continue;
        }
        _buffer = _buffer << 6 | decode(c.charCodeAt(0));
        _buflen += 6;
      }
      var n = _buffer >>> _buflen - 8 & 255;
      _buflen -= 8;
      return n;
    };
    var decode = /* @__PURE__ */ __name(function(c) {
      if (65 <= c && c <= 90) {
        return c - 65;
      } else if (97 <= c && c <= 122) {
        return c - 97 + 26;
      } else if (48 <= c && c <= 57) {
        return c - 48 + 52;
      } else if (c == 43) {
        return 62;
      } else if (c == 47) {
        return 63;
      } else {
        throw "c:" + c;
      }
    }, "decode");
    return _this;
  }, "base64DecodeInputStream");
  var gifImage = /* @__PURE__ */ __name(function(width, height) {
    var _width = width;
    var _height = height;
    var _data = new Array(width * height);
    var _this = {};
    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };
    _this.write = function(out) {
      out.writeString("GIF87a");
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(128);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(0);
      out.writeByte(255);
      out.writeByte(255);
      out.writeByte(255);
      out.writeString(",");
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);
      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);
      out.writeByte(lzwMinCodeSize);
      var offset = 0;
      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }
      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0);
      out.writeString(";");
    };
    var bitOutputStream = /* @__PURE__ */ __name(function(out) {
      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;
      var _this2 = {};
      _this2.write = function(data, length) {
        if (data >>> length != 0) {
          throw "length over";
        }
        while (_bitLength + length >= 8) {
          _out.writeByte(255 & (data << _bitLength | _bitBuffer));
          length -= 8 - _bitLength;
          data >>>= 8 - _bitLength;
          _bitBuffer = 0;
          _bitLength = 0;
        }
        _bitBuffer = data << _bitLength | _bitBuffer;
        _bitLength = _bitLength + length;
      };
      _this2.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };
      return _this2;
    }, "bitOutputStream");
    var getLZWRaster = /* @__PURE__ */ __name(function(lzwMinCodeSize) {
      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;
      var table = lzwTable();
      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i));
      }
      table.add(String.fromCharCode(clearCode));
      table.add(String.fromCharCode(endCode));
      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);
      bitOut.write(clearCode, bitLength);
      var dataIndex = 0;
      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;
      while (dataIndex < _data.length) {
        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;
        if (table.contains(s + c)) {
          s = s + c;
        } else {
          bitOut.write(table.indexOf(s), bitLength);
          if (table.size() < 4095) {
            if (table.size() == 1 << bitLength) {
              bitLength += 1;
            }
            table.add(s + c);
          }
          s = c;
        }
      }
      bitOut.write(table.indexOf(s), bitLength);
      bitOut.write(endCode, bitLength);
      bitOut.flush();
      return byteOut.toByteArray();
    }, "getLZWRaster");
    var lzwTable = /* @__PURE__ */ __name(function() {
      var _map = {};
      var _size = 0;
      var _this2 = {};
      _this2.add = function(key) {
        if (_this2.contains(key)) {
          throw "dup key:" + key;
        }
        _map[key] = _size;
        _size += 1;
      };
      _this2.size = function() {
        return _size;
      };
      _this2.indexOf = function(key) {
        return _map[key];
      };
      _this2.contains = function(key) {
        return typeof _map[key] != "undefined";
      };
      return _this2;
    }, "lzwTable");
    return _this;
  }, "gifImage");
  var createDataURL = /* @__PURE__ */ __name(function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y));
      }
    }
    var b = byteArrayOutputStream();
    gif.write(b);
    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();
    return "data:image/gif;base64," + base64;
  }, "createDataURL");
  return qrcode2;
}();
var qrcode_default = qrcode;

// src/index.js
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};
var PLANS = ["standard", "annual"];
var PILOT_DAYS = 30;
var SESSION_DAYS = 30;
var PBKDF2_ITER = 2e4;
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS }
  });
}
__name(json, "json");
function bearer(request) {
  const h = request.headers.get("Authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
}
__name(bearer, "bearer");
function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
__name(slugify, "slugify");
function esc(s) {
  return String(s == null ? "" : s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
  );
}
__name(esc, "esc");
var siteUrl = /* @__PURE__ */ __name((env) => (env.SITE_URL || "https://clinora.trychairside.com").replace(/\/+$/, ""), "siteUrl");
var scanUrl = /* @__PURE__ */ __name((env, slug) => `${siteUrl(env)}/scan.html?p=${encodeURIComponent(slug)}`, "scanUrl");
function b64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
__name(b64, "b64");
function randomBytes(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}
__name(randomBytes, "randomBytes");
function newToken(bytes = 32) {
  return b64(randomBytes(bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(newToken, "newToken");
function newPassword() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const r = randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) {
    s += abc[r[i] % abc.length];
    if (i === 3 || i === 7)
      s += "-";
  }
  return s;
}
__name(newPassword, "newPassword");
async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(sha256, "sha256");
async function pbkdf2(password, saltB64, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
  return b64(bits);
}
__name(pbkdf2, "pbkdf2");
async function hashPassword(password) {
  const salt = b64(randomBytes(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITER);
  return { password_hash: `pbkdf2-sha256$${PBKDF2_ITER}$${hash}`, password_salt: salt };
}
__name(hashPassword, "hashPassword");
function sameString(a, b) {
  if (a.length !== b.length)
    return false;
  let d = 0;
  for (let i = 0; i < a.length; i++)
    d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
__name(sameString, "sameString");
async function checkPassword(password, row) {
  const parts = String(row.password_hash || "").split("$");
  if (parts.length !== 3)
    return false;
  const iter = parseInt(parts[1], 10);
  const got = await pbkdf2(password, row.password_salt, iter);
  return sameString(got, parts[2]);
}
__name(checkPassword, "checkPassword");
async function createSession(env, slug) {
  const token = newToken(32);
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, slug, expires_at) VALUES (?, ?, datetime('now', ?))"
  ).bind(await sha256(token), slug, `+${SESSION_DAYS} days`).run();
  return token;
}
__name(createSession, "createSession");
async function endSessions(env, slug) {
  await env.DB.prepare("DELETE FROM sessions WHERE slug = ?").bind(slug).run();
}
__name(endSessions, "endSessions");
async function authClient(env, request) {
  const token = bearer(request);
  if (!token)
    return { error: json({ error: "Please log in." }, 401) };
  const row = await env.DB.prepare(
    "SELECT c.* FROM sessions s JOIN clients c ON c.slug = s.slug WHERE s.token_hash = ? AND s.expires_at > datetime('now')"
  ).bind(await sha256(token)).first();
  if (!row)
    return { error: json({ error: "Your session has ended. Please log in again." }, 401) };
  if (row.active === 0)
    return { error: json({ error: "This account is paused. Please contact Clinora." }, 403) };
  return { client: row, token };
}
__name(authClient, "authClient");
function isAdmin(env, request) {
  const t = bearer(request);
  return !!env.ADMIN_TOKEN && t.length > 0 && sameString(t, env.ADMIN_TOKEN);
}
__name(isAdmin, "isAdmin");
function qrFor(env, slug) {
  const q = qrcode_default(0, "M");
  q.addData(scanUrl(env, slug));
  q.make();
  return q;
}
__name(qrFor, "qrFor");
function qrEmailTable(env, slug, cell = 5) {
  const q = qrFor(env, slug);
  const n = q.getModuleCount();
  const quiet = 4;
  const size = n + quiet * 2;
  let rows = "";
  for (let r = 0; r < size; r++) {
    let tds = "";
    let c = 0;
    while (c < size) {
      const dark = /* @__PURE__ */ __name((x, y) => x >= quiet && y >= quiet && x < quiet + n && y < quiet + n && q.isDark(y - quiet, x - quiet), "dark");
      const d = dark(c, r);
      let span = 1;
      while (c + span < size && dark(c + span, r) === d)
        span++;
      tds += `<td colspan="${span}" width="${cell * span}" height="${cell}" bgcolor="${d ? "#1f1418" : "#ffffff"}"></td>`;
      c += span;
    }
    rows += `<tr>${tds}</tr>`;
  }
  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;table-layout:fixed">${rows}</table>`;
}
__name(qrEmailTable, "qrEmailTable");
var ROSE = "#b4475f";
async function sendEmail(env, to, subject, html) {
  if (!env.RESEND_API_KEY)
    return { skipped: "no RESEND_API_KEY set" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.FROM_EMAIL || "Clinora <onboarding@resend.dev>", to: [to], subject, html })
  });
  if (!res.ok)
    return { error: `resend ${res.status}: ${await res.text()}` };
  return { ok: true };
}
__name(sendEmail, "sendEmail");
function shell(title, inner) {
  return `
  <div style="font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#2a1d21">
    <div style="background:${ROSE};color:#fff;padding:18px 22px;border-radius:12px 12px 0 0">
      <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:.85">Clinora</div>
      <div style="font-size:18px;font-weight:600;margin-top:4px">${title}</div>
    </div>
    <div style="border:1px solid #efe3e6;border-top:none;border-radius:0 0 12px 12px;padding:22px">${inner}</div>
    <p style="color:#a8999d;font-size:11px;text-align:center;margin:14px 0 0">Clinora \xB7 client feedback for med spas and aesthetic clinics</p>
  </div>`;
}
__name(shell, "shell");
async function sendComplaintEmail(env, client) {
  const dash = `${siteUrl(env)}/dashboard.html`;
  const html = shell("New private feedback", `
    <p style="margin:0 0 14px">A client at <strong>${esc(client.spa_name)}</strong> left private feedback.</p>
    <p style="margin:0 0 16px">Log in to read it and reply. A quick, personal reply within 24 hours is what turns an unhappy visit around.</p>
    <p style="margin:0"><a href="${esc(dash)}" style="background:${ROSE};color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:600;font-size:14px">Open your dashboard</a></p>`);
  return sendEmail(env, client.email, `New private feedback for ${client.spa_name}`, html);
}
__name(sendComplaintEmail, "sendComplaintEmail");
async function sendWelcomeEmail(env, client, password, isReset) {
  const dash = `${siteUrl(env)}/dashboard.html`;
  const title = isReset ? "Your new Clinora password" : `Welcome to Clinora, ${esc(client.spa_name)}`;
  const intro = isReset ? "Here is your new password. Your old password no longer works." : "Your Clinora account is live. Here's everything you need:";
  const html = shell(title, `
    <p style="margin:0 0 14px">Hi ${esc(client.spa_name)} team,</p>
    <p style="margin:0 0 14px">${intro}</p>
    <table style="font-size:14px;border-collapse:collapse;margin:0 0 16px">
      <tr><td style="color:#8f7f84;padding:3px 14px 3px 0">Log in</td><td><a href="${esc(dash)}" style="color:${ROSE}">${esc(dash.replace(/^https?:\/\//, ""))}</a></td></tr>
      <tr><td style="color:#8f7f84;padding:3px 14px 3px 0">Email</td><td>${esc(client.email)}</td></tr>
      <tr><td style="color:#8f7f84;padding:3px 14px 3px 0">Password</td><td style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:600">${esc(password)}</td></tr>
    </table>
    ${isReset ? "" : `
    <p style="margin:0 0 10px"><strong>Your QR code</strong> \u2014 print it for your front desk, or download a print-ready copy from your dashboard:</p>
    <div style="margin:0 0 16px">${qrEmailTable(env, client.slug)}</div>
    <p style="margin:0 0 14px"><strong>How it works:</strong> clients scan after their treatment. Happy clients go straight to your Google review page; anyone unhappy can tell you privately first, so you can make it right.</p>
    <p style="margin:0 0 14px">Your first ${PILOT_DAYS} days are a free pilot.</p>`}
    <p style="margin:0">You can change your password in Settings after you log in. Questions? Just reply to this email.</p>
    <p style="margin:14px 0 0">\u2014 Clinora</p>`);
  return sendEmail(env, client.email, isReset ? "Your new Clinora password" : `Welcome to Clinora, ${client.spa_name}`, html);
}
__name(sendWelcomeEmail, "sendWelcomeEmail");
var src_default = {
  async fetch(request, env) {
    if (request.method === "OPTIONS")
      return new Response(null, { headers: CORS });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");
    let body = {};
    if (["POST", "PUT", "DELETE"].includes(request.method)) {
      try {
        body = await request.json();
      } catch {
        body = {};
      }
    }
    try {
      if (path === "/api/health")
        return json({ ok: true, service: "clinora" });
      if (path === "/api/track" && request.method === "POST") {
        const slug = slugify(body.slug);
        const action = String(body.action || "");
        if (!slug || !["scan", "happy", "unhappy"].includes(action))
          return json({ error: "bad request" }, 400);
        const c = await env.DB.prepare("SELECT active FROM clients WHERE slug = ?").bind(slug).first();
        if (!c || c.active === 0)
          return json({ error: "unknown spa" }, 404);
        await env.DB.prepare("INSERT INTO events (slug, action) VALUES (?, ?)").bind(slug, action).run();
        return json({ ok: true });
      }
      if (path === "/api/complaint" && request.method === "POST") {
        const slug = slugify(body.slug);
        const message = String(body.message || "").trim();
        if (!slug || !message)
          return json({ error: "slug and message required" }, 400);
        const client = await env.DB.prepare("SELECT * FROM clients WHERE slug = ?").bind(slug).first();
        if (!client)
          return json({ error: "unknown spa" }, 404);
        if (client.active === 0)
          return json({ error: "paused" }, 403);
        const name = (body.name || "").toString().slice(0, 120) || null;
        const contact = (body.contact || "").toString().slice(0, 200) || null;
        await env.DB.prepare(
          "INSERT INTO complaints (slug, message, name, contact) VALUES (?, ?, ?, ?)"
        ).bind(slug, message.slice(0, 4e3), name, contact).run();
        await env.DB.prepare("INSERT INTO events (slug, action) VALUES (?, 'unhappy')").bind(slug).run();
        const mail = await sendComplaintEmail(env, client);
        return json({ ok: true, emailed: mail.ok === true });
      }
      if (path === "/api/practice" && request.method === "GET") {
        const slug = slugify(url.searchParams.get("slug"));
        if (!slug)
          return json({ error: "missing slug" }, 400);
        const row = await env.DB.prepare("SELECT slug, spa_name, provider_name, google_url, active FROM clients WHERE slug = ?").bind(slug).first();
        if (!row || row.active === 0)
          return json({ error: "unknown spa" }, 404);
        return json({ slug: row.slug, spa_name: row.spa_name, provider_name: row.provider_name, google_url: row.google_url });
      }
      if (path === "/api/qr.svg" && request.method === "GET") {
        const slug = slugify(url.searchParams.get("slug"));
        const row = slug && await env.DB.prepare("SELECT slug FROM clients WHERE slug = ?").bind(slug).first();
        if (!row)
          return json({ error: "unknown spa" }, 404);
        const svg = qrFor(env, slug).createSvgTag({ cellSize: 10, margin: 40, scalable: true });
        return new Response(svg, {
          headers: { "Content-Type": "image/svg+xml", "Content-Disposition": `inline; filename="clinora-qr-${slug}.svg"`, ...CORS }
        });
      }
      if (path === "/api/login" && request.method === "POST") {
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const generic = json({ error: "Incorrect email or password." }, 401);
        if (!email || !password)
          return generic;
        const row = await env.DB.prepare("SELECT * FROM clients WHERE lower(email) = ?").bind(email).first();
        if (!row)
          return generic;
        if (!await checkPassword(password, row))
          return generic;
        if (row.active === 0)
          return json({ error: "This account is paused. Please contact Clinora." }, 403);
        const token = await createSession(env, row.slug);
        await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
        return json({
          ok: true,
          token,
          client: { slug: row.slug, spa_name: row.spa_name, provider_name: row.provider_name, email: row.email, google_url: row.google_url }
        });
      }
      if (path === "/api/logout" && request.method === "POST") {
        const t = bearer(request);
        if (t)
          await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(t)).run();
        return json({ ok: true });
      }
      if (path === "/api/me" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const c = a.client;
        return json({ client: { slug: c.slug, spa_name: c.spa_name, provider_name: c.provider_name, email: c.email, google_url: c.google_url } });
      }
      if (path === "/api/password" && request.method === "POST") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const current = String(body.current || "");
        const next = String(body.next || "");
        if (!await checkPassword(current, a.client))
          return json({ error: "Your current password is incorrect." }, 400);
        if (next.length < 10)
          return json({ error: "Your new password needs at least 10 characters." }, 400);
        const h = await hashPassword(next);
        const keep = await sha256(a.token);
        await env.DB.batch([
          env.DB.prepare("UPDATE clients SET password_hash = ?, password_salt = ? WHERE slug = ?").bind(h.password_hash, h.password_salt, a.client.slug),
          env.DB.prepare("DELETE FROM sessions WHERE slug = ? AND token_hash != ?").bind(a.client.slug, keep)
        ]);
        return json({ ok: true });
      }
      if (path === "/api/stats" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const slug = a.client.slug;
        const rows = await env.DB.prepare("SELECT action, COUNT(*) AS n FROM events WHERE slug = ? GROUP BY action").bind(slug).all();
        const counts = { scan: 0, happy: 0, unhappy: 0 };
        for (const r2 of rows.results || [])
          counts[r2.action] = r2.n;
        const comp = await env.DB.prepare("SELECT COUNT(*) AS n FROM complaints WHERE slug = ?").bind(slug).first();
        const rec = await env.DB.prepare(
          "SELECT status, COUNT(*) AS n FROM complaints WHERE slug = ? AND created_at >= datetime('now','-30 days') GROUP BY status"
        ).bind(slug).all();
        const r = { new: 0, contacted: 0, resolved: 0, unresolved: 0 };
        for (const x of rec.results || [])
          if (x.status in r)
            r[x.status] = x.n;
        const total30 = r.new + r.contacted + r.resolved + r.unresolved;
        return json({
          scans: counts.scan,
          happy: counts.happy,
          unhappy: counts.unhappy,
          complaints: comp ? comp.n : 0,
          recovery: { ...r, open: r.new + r.contacted, total: total30, rate: total30 ? Math.round(r.resolved / total30 * 100) : null }
        });
      }
      if (path === "/api/timeseries" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const slug = a.client.slug;
        let days = parseInt(url.searchParams.get("days") || "30", 10);
        if (!Number.isFinite(days) || days < 7)
          days = 30;
        if (days > 180)
          days = 180;
        const rows = await env.DB.prepare(
          "SELECT substr(created_at,1,10) AS day, action, COUNT(*) AS n FROM events WHERE slug = ? AND action IN ('happy','unhappy') AND created_at >= datetime('now', ?) GROUP BY day, action"
        ).bind(slug, `-${days} days`).all();
        const byDay = {};
        for (const r of rows.results || []) {
          byDay[r.day] = byDay[r.day] || { happy: 0, unhappy: 0 };
          byDay[r.day][r.action] = r.n;
        }
        const series = [];
        const today = /* @__PURE__ */ new Date();
        for (let i = days - 1; i >= 0; i--) {
          const key = new Date(today.getTime() - i * 864e5).toISOString().slice(0, 10);
          const v = byDay[key] || { happy: 0, unhappy: 0 };
          series.push({ day: key, happy: v.happy || 0, unhappy: v.unhappy || 0 });
        }
        return json({ days, series });
      }
      if (path === "/api/complaints" && request.method === "GET") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const rows = await env.DB.prepare(
          "SELECT id, message, name, contact, status, contacted_at, resolved_at, resolution_note, created_at FROM complaints WHERE slug = ? ORDER BY id DESC LIMIT 200"
        ).bind(a.client.slug).all();
        return json({ complaints: rows.results || [] });
      }
      const cm = path.match(/^\/api\/complaints\/(\d+)\/status$/);
      if (cm && request.method === "POST") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const id = parseInt(cm[1], 10);
        const status = String(body.status || "");
        if (!["new", "contacted", "resolved", "unresolved"].includes(status))
          return json({ error: "Unknown status" }, 400);
        const row = await env.DB.prepare("SELECT id, contacted_at FROM complaints WHERE id = ? AND slug = ?").bind(id, a.client.slug).first();
        if (!row)
          return json({ error: "Not found" }, 404);
        const note = body.note != null ? String(body.note).slice(0, 1e3) : null;
        await env.DB.prepare(
          "UPDATE complaints SET status = ?, contacted_at = CASE WHEN ? IN ('contacted','resolved','unresolved') THEN COALESCE(contacted_at, datetime('now')) ELSE contacted_at END, resolved_at = CASE WHEN ? IN ('resolved','unresolved') THEN datetime('now') ELSE NULL END, resolution_note = COALESCE(?, resolution_note) WHERE id = ? AND slug = ?"
        ).bind(status, status, status, note, id, a.client.slug).run();
        return json({ ok: true, id, status });
      }
      if (path === "/api/profile" && request.method === "PUT") {
        const a = await authClient(env, request);
        if (a.error)
          return a.error;
        const c = a.client;
        const provider = body.provider_name != null ? String(body.provider_name).slice(0, 160) : c.provider_name;
        const email = body.email != null ? String(body.email).trim().slice(0, 200) : c.email;
        const google = body.google_url != null ? String(body.google_url).slice(0, 500) : c.google_url;
        if (!email)
          return json({ error: "email required" }, 400);
        const taken = await env.DB.prepare("SELECT slug FROM clients WHERE lower(email) = ? AND slug != ?").bind(email.toLowerCase(), c.slug).first();
        if (taken)
          return json({ error: "That email is already used by another account." }, 409);
        await env.DB.prepare("UPDATE clients SET provider_name = ?, email = ?, google_url = ? WHERE slug = ?").bind(provider, email, google, c.slug).run();
        return json({ ok: true });
      }
      if (path.startsWith("/api/admin/")) {
        if (!isAdmin(env, request))
          return json({ error: "Wrong code" }, 401);
        if (path === "/api/admin/clients" && request.method === "GET") {
          const rows = await env.DB.prepare(
            "SELECT c.slug, c.spa_name, c.provider_name, c.email, c.google_url, c.plan, c.active, c.pilot_ends, c.created_at, (SELECT COUNT(*) FROM events e WHERE e.slug = c.slug AND e.action = 'scan'  AND e.created_at >= datetime('now','-30 days')) AS scans_30d, (SELECT COUNT(*) FROM events e WHERE e.slug = c.slug AND e.action = 'happy' AND e.created_at >= datetime('now','-30 days')) AS happy_30d, (SELECT COUNT(*) FROM complaints k WHERE k.slug = c.slug AND k.created_at >= datetime('now','-30 days')) AS complaints_30d FROM clients c ORDER BY c.created_at DESC"
          ).all();
          return json({ clients: rows.results || [], site_url: siteUrl(env) });
        }
        if (path === "/api/admin/clients" && request.method === "POST") {
          const spa = String(body.spa_name || "").trim();
          const email = String(body.email || "").trim();
          if (!spa || !email)
            return json({ error: "Spa name and login email are required." }, 400);
          const slug = slugify(body.slug || spa);
          if (!slug)
            return json({ error: "Could not make a scan-link code from that name." }, 400);
          const plan = String(body.plan || "standard").toLowerCase();
          if (!PLANS.includes(plan))
            return json({ error: `Plan must be one of: ${PLANS.join(", ")}` }, 400);
          if (await env.DB.prepare("SELECT slug FROM clients WHERE slug = ?").bind(slug).first())
            return json({ error: `The code '${slug}' is already taken. Pick another.` }, 409);
          if (await env.DB.prepare("SELECT slug FROM clients WHERE lower(email) = ?").bind(email.toLowerCase()).first())
            return json({ error: "That email already has a Clinora account." }, 409);
          const password = newPassword();
          const h = await hashPassword(password);
          await env.DB.prepare(
            "INSERT INTO clients (slug, spa_name, provider_name, email, google_url, password_hash, password_salt, plan, pilot_ends) VALUES (?,?,?,?,?,?,?,?, date('now', ?))"
          ).bind(slug, spa, body.provider_name || null, email, body.google_url || null, h.password_hash, h.password_salt, plan, `+${PILOT_DAYS} days`).run();
          const client = { slug, spa_name: spa, email };
          const mail = await sendWelcomeEmail(env, client, password, false);
          return json({ ok: true, slug, password, scan_url: scanUrl(env, slug), qr_url: `${url.origin}/api/qr.svg?slug=${slug}`, emailed: mail.ok === true, mail });
        }
        const m = path.match(/^\/api\/admin\/clients\/([a-z0-9-]+)(?:\/(status|reset-password|plan))?$/);
        if (m) {
          const slug = m[1];
          const action = m[2];
          const row = await env.DB.prepare("SELECT * FROM clients WHERE slug = ?").bind(slug).first();
          if (!row)
            return json({ error: "Unknown spa" }, 404);
          if (action === "status" && request.method === "POST") {
            const active = body.active ? 1 : 0;
            await env.DB.prepare("UPDATE clients SET active = ? WHERE slug = ?").bind(active, slug).run();
            if (!active)
              await endSessions(env, slug);
            return json({ ok: true, slug, active });
          }
          if (action === "reset-password" && request.method === "POST") {
            const password = newPassword();
            const h = await hashPassword(password);
            await env.DB.prepare("UPDATE clients SET password_hash = ?, password_salt = ? WHERE slug = ?").bind(h.password_hash, h.password_salt, slug).run();
            await endSessions(env, slug);
            const mail = await sendWelcomeEmail(env, row, password, true);
            return json({ ok: true, slug, password, emailed: mail.ok === true, mail });
          }
          if (action === "plan" && request.method === "POST") {
            const plan = String(body.plan || "").toLowerCase();
            if (!PLANS.includes(plan))
              return json({ error: `Plan must be one of: ${PLANS.join(", ")}` }, 400);
            await env.DB.prepare("UPDATE clients SET plan = ? WHERE slug = ?").bind(plan, slug).run();
            return json({ ok: true, slug, plan });
          }
          if (!action && request.method === "DELETE") {
            if (String(body.confirm || "").trim() !== row.spa_name)
              return json({ error: "The name you typed doesn't match this spa exactly." }, 400);
            await env.DB.batch([
              env.DB.prepare("DELETE FROM events WHERE slug = ?").bind(slug),
              env.DB.prepare("DELETE FROM complaints WHERE slug = ?").bind(slug),
              env.DB.prepare("DELETE FROM sessions WHERE slug = ?").bind(slug),
              env.DB.prepare("DELETE FROM clients WHERE slug = ?").bind(slug)
            ]);
            return json({ ok: true, removed: slug });
          }
        }
        return json({ error: "not found", path }, 404);
      }
      return json({ error: "not found", path }, 404);
    } catch (err) {
      return json({ error: "server error", detail: String(err && err.message || err) }, 500);
    }
  }
};
export {
  src_default as default
};
//# sourceMappingURL=index.js.map
