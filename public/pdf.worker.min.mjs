/**
 * @licstart The following is the entire license notice for the
 * Javascript code in this page
 *
 * Copyright 2024 Mozilla Foundation
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
  * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * @licend The above is the entire license notice for the
 * Javascript code in this page
 */

"use strict";
var pdfjsLib = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/pdf.worker.js
  var pdf_worker_exports = {};
  __export(pdf_worker_exports, {
    WorkerMessageHandler: () => WorkerMessageHandler
  });

  // src/core/worker.js
  var WorkerTask = class {
    constructor(name) {
      this.name = name;
      this.callback = null;
      this.isReady = false;
      this._capability = new PromiseCapability();
    }
    get finished() {
      return this._capability.promise;
    }
    finish() {
      this._capability.resolve();
    }
    terminate() {
      this._capability.resolve();
    }
    run() {
      try {
        this.callback(this._capability);
      } catch (ex) {
        this._capability.reject(ex);
      }
    }
  };
  var WorkerMessageHandler = {
    setup(handler, port) {
      const testReady = () => {
        if (ready) {
          port.postMessage({
            source: "worker",
            action: "ready"
          });
          return;
        }
        setTimeout(testReady, 0);
      };
      let ready = false;
      port.onmessage = function(event) {
        const data = event.data;
        if (data.source !== "main") {
          return;
        }
        if (data.action === "configure") {
          WorkerMessageHandler.create(handler, port, data.data);
          ready = true;
          testReady();
        } else if (data.action === "terminate") {
          handler.terminate();
        } else {
          handler.send(data, event.ports);
        }
      };
    },
    create(handler, port, data) {
      handler.verbose = data.verbose;
      handler.isOffscreen = data.isOffscreen;
      const pdfManager = new PDFManager(new LocalPdfManager(data.pdfBug, data.workerSrc), data.owner, data.docBaseUrl, data.enableXfa);
      handler.pdfManager = pdfManager;
      handler.maxImageSize = data.maxImageSize;
      handler.fontRegistry = new FontRegistry();
    },
    createFake(handler, port) {
      if (typeof PDFJSDev === "undefined" || !PDFJSDev.test("MOZCENTRAL || CHROME || GENERIC || LIB")) {
        throw new Error("Not implemented: createFake");
      }
      if (typeof PDFJSDev !== "undefined" && PDFJSDev.test("CHROME")) {
        console.error("The PDF.js fake worker is not supported in the Chrome extension.");
      }
      handler.pdfManager = new PDFManager(new FakePdfManager(), null, null, false);
      handler.maxImageSize = -1;
      handler.fontRegistry = new FontRegistry();
    }
  };

  // src/shared/util.js
  var con = ((globalThis, name) => globalThis[name] || (globalThis[name] = {}))(globalThis, "pdfjsSharedUtil");
  var {
    AbortException,
    AnnotationEditorType,
    AnnotationMode,
    assert,
    bytesToString,
    createValidAbsoluteUrl,
    DOMException,
    getModificationDate,
    getVerbosityLevel,
    info,
    isObject,
    isSameOrigin,
    isString,
    noContextMenu,
    normalizeUnicode,
    OPS,
    PasswordResponses,
    PermissionFlag,
    postMessageTransfers,
    PromiseCapability,
    shadow,
    stringToBytes,
    stringToUTF8String,
    Util,
    VerbosityLevel,
    warn
  } = con;

  // src/core/message_handler.js
  var BaseMessageHandler = class {
    constructor(name, comObj) {
      this.name = name;
      this.comObj = comObj;
      this.callbackIndex = 1;
      this.callbacks = {};
      this.taskRepo = {};
      this.comObj.onmessage = this.onComObjOnMessage.bind(this);
    }
    onComObjOnMessage(event) {
      const data = event.data;
      if (data.targetName !== this.name) {
        return;
      }
      if (this.verbose) {
        console.log(`${this.name} - received message:`, data);
      }
      const callbackId = data.callbackId;
      if (callbackId) {
        const cb = this.callbacks[callbackId];
        if (data.action === "release") {
          delete this.callbacks[callbackId];
        } else if (cb) {
          cb(data.data);
        }
        return;
      }
      if (!data.action) {
        throw new Error(`action is not specified for message from ${data.sourceName}`);
      }
      const task = this.taskRepo[data.action];
      if (!task) {
        throw new Error(`action ${data.action} is not supported by ${this.name}`);
      }
      task.run(data.data, (data2) => this.send("response", callbackId, data2), event.ports);
    }
    send(action, callbackId, data, ports) {
      if (!action) {
        throw new Error("action is not specified");
      }
      const message = {
        sourceName: this.name,
        action,
        callbackId,
        data
      };
      if (this.verbose) {
        console.log(`${this.name} - sending message:`, message);
      }
      this.comObj.postMessage(message, ports);
    }
    sendWithPromise(action, data) {
      const callbackId = this.callbackIndex++;
      const capability = new PromiseCapability();
      this.callbacks[callbackId] = capability.resolve;
      this.send(action, callbackId, data);
      return capability.promise;
    }
    sendWithStream(action, data) {
      const callbackId = this.callbackIndex++;
      const capability = new PromiseCapability();
      let lastStream;
      const onStream = (streamData) => {
        if (!lastStream) {
          lastStream = new Stream(streamData.length, this.name);
          capability.resolve(lastStream);
        }
        lastStream.push(streamData.chunk);
        if (streamData.done) {
          lastStream.close();
        }
      };
      this.callbacks[callbackId] = onStream;
      this.send(action, callbackId, data);
      return capability.promise;
    }
    registerTask(task) {
      this.taskRepo[task.name] = task;
    }
  };
  var MessageHandler = class extends BaseMessageHandler {
    constructor(name, docId, comObj) {
      super(name, comObj);
      this.docId = docId;
      this.docId末尾 = docId.substr(docId.length - 1);
    }
    send(action, callbackId, data, ports) {
      const message = {
        sourceName: this.name,
        docId: this.docId,
        action,
        callbackId,
        data
      };
      if (this.verbose) {
        console.log(`${this.name} (id:${this.docId末尾}) - sending message:`, message);
      }
      this.comObj.postMessage(message, ports);
    }
    onComObjOnMessage(event) {
      const data = event.data;
      if (data.targetName !== this.name || data.docId !== this.docId) {
        return;
      }
      super.onComObjOnMessage(event);
    }
  };

  // src/core/data_queue.js
  var DataQueue = class {
    constructor() {
      this.queue = [];
      this._isPaused = false;
      this.capability = new PromiseCapability();
      this.progress = 0;
      this.total = 0;
    }
    get isPaused() {
      return this._isPaused;
    }
    enqueue(data) {
      this.queue.push(data);
      this.total += data.byteLength;
    }
    dequeue() {
      return this.queue.shift();
    }
    pause() {
      this._isPaused = true;
    }
    resume() {
      this._isPaused = false;
      Promise.resolve().then(() => this.capability.resolve());
    }
    close() {
      this.queue.length = 0;
    }
  };

  // src/core/jpx.js
  var JpxImage = class {
    constructor() {
      this.failOnCorruptedImage = false;
    }
    parse(data) {
      const head = new Uint8Array(data.subarray(0, 4));
      if (head[0] === 255 && head[1] === 79 && head[2] === 255 && head[3] === 81) {
        this.parseCodestream(data, 0, data.length);
        return;
      }
      const bix = new JpxBoxContext(data, this.failOnCorruptedImage);
      const signatureBox = bix.getBox();
      if (!signatureBox) {
        this.handleCorruptedImage(
          `No JPEG2000 'signature' box found, trying to parse as codestream.`
        );
        this.parseCodestream(data, 0, data.length);
        return;
      }
      if (signatureBox.type !== 1783636000) {
        this.handleCorruptedImage(
          `Invalid 'signature' box, trying to parse as codestream.`
        );
        this.parseCodestream(data, 0, data.length);
        return;
      }
      if (signatureBox.data.length !== 4 || signatureBox.data[0] !== 13 || signatureBox.data[1] !== 10 || signatureBox.data[2] !== 135 || signatureBox
      .data[3] !== 10) {
        this.handleCorruptedImage(
          `Invalid 'signature' box content, trying to parse as codestream.`
        );
        this.parseCodestream(data, 0, data.length);
        return;
      }
      const fileTypeBox = bix.getBox();
      if (!fileTypeBox || fileTypeBox.type !== 1718909296) {
        this.handleCorruptedImage(
          `No JPEG2000 'fileType' box found, trying to parse as codestream.`
        );
        this.parseCodestream(data, 0, data.length);
        return;
      }
      let headerBox, codestreamBox;
      while (true) {
        const box = bix.getBox();
        if (!box) {
          break;
        }
        if (box.type === 1785737827) {
          if (box.length < 8 + 14) {
            this.handleCorruptedImage(`Invalid 'header' box.`);
            break;
          }
          if (headerBox) {
            this.handleCorruptedImage(`Multiple 'header' boxes found.`);
            break;
          }
          headerBox = box;
        } else if (box.type === 1668246640) {
          if (codestreamBox) {
            this.handleCorruptedImage(`Multiple 'codestream' boxes found.`);
            break;
          }
          codestreamBox = box;
        }
      }
      if (!headerBox) {
        this.handleCorruptedImage(`No 'header' box found.`);
        return;
      }
      const imageHeaderBox = new JpxBoxContext(
        headerBox.data.subarray(8),
        this.failOnCorruptedImage
      ).getBox();
      if (!imageHeaderBox) {
        this.handleCorruptedImage(`No 'imageHeader' box found.`);
        return;
      }
      if (imageHeaderBox.type !== 1768449138) {
        this.handleCorruptedImage(`Invalid 'imageHeader' box.`);
        return;
      }
      if (imageHeaderBox.length < 14) {
        this.handleCorruptedImage(`Invalid 'imageHeader' box length.`);
        return;
      }
      const imageHeader = imageHeaderBox.data;
      this.height = imageHeader[0] << 24 | imageHeader[1] << 16 | imageHeader[2] << 8 | imageHeader[3];
      this.width = imageHeader[4] << 24 | imageHeader[5] << 16 | imageHeader[6] << 8 | imageHeader[7];
      const componentsCount = imageHeader[8] << 8 | imageHeader[9];
      const bitsPerComponent = imageHeader[10];
      this.bitsPerComponent = (bitsPerComponent & 127) + 1;
      this.signed = !!(bitsPerComponent & 128);
      if (!codestreamBox) {
        this.handleCorruptedImage(`No 'codestream' box found.`);
        return;
      }
      this.parseCodestream(codestreamBox.data, 0, codestreamBox.data.length);
    }
    parseCodestream(data, start, end) {
      const context = new JpxCodestreamContext(data, start, end);
      const soc = context.readMarker();
      if (soc !== 65359) {
        this.handleCorruptedImage("Invalid codestream.");
        return;
      }
      while (context.offset < context.end) {
        const marker = context.readMarker();
        if (marker >= 65488 && marker <= 65535) {
          break;
        }
        const len = context.readUint16();
        const remaining = len - 2;
        switch (marker) {
          case 65361:
            const siz = new JpxSiz(context.data, context.offset, remaining);
            this.width = siz.Xsiz;
            this.height = siz.Ysiz;
            this.componentsCount = siz.Csiz;
            const components = [];
            for (let i = 0; i < this.componentsCount; i++) {
              const depth = siz.Ssiz[i] & 127;
              const bpc = depth < 7 ? depth + 1 : 128 - (depth - 7);
              components.push({
                bitsPerComponent: bpc,
                horizontalSubsampling: siz.XRsiz[i],
                verticalSubsampling: siz.YRsiz[i]
              });
            }
            this.components = components;
            break;
          case 65362:
          case 65363:
          case 65372:
          case 65373:
          case 65375:
          case 65376:
          case 65377:
          case 65378:
          case 65380:
          case 65381:
          case 65382:
          case 65424:
          case 65425:
          case 65426:
          case 65427:
          case 65428:
          case 65429:
          case 65430:
          case 65431:
          case 65432:
          case 65433:
            break;
          case 65392:
            break;
          default:
            info("Unknown codestream marker " + marker.toString(16));
            break;
        }
        context.offset += remaining;
      }
    }
    handleCorruptedImage(msg) {
      if (this.failOnCorruptedImage) {
        throw new Error(msg);
      } else {
        warn(msg);
      }
    }
  };
  var JpxBoxContext = class {
    constructor(data, failOnCorruptedImage) {
      this.data = data;
      this.failOnCorruptedImage = failOnCorruptedImage;
      this.offset = 0;
    }
    getBox() {
      const data = this.data;
      const offset = this.offset;
      if (offset >= data.length) {
        return null;
      }
      let length = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
      if (length === 0) {
        return null;
      }
      const type = data[offset + 4] << 24 | data[offset + 5] << 16 | data[offset + 6] << 8 | data[offset + 7];
      if (length === 1) {
        if (offset + 16 > data.length) {
          if (this.failOnCorruptedImage) {
            throw new Error(
              "Invalid box length in JPX stream: " + (offset + 16) + ", stream size: " + data.length
            );
          }
          return null;
        }
        length = data[offset + 8] << 56 | data[offset + 9] << 48 | data[offset + 10] << 40 | data[offset + 11] << 32 | data[offset + 12] << 24 | data[
        offset + 13] << 16 | data[offset + 14] << 8 | data[offset + 15];
        this.offset += 16;
      } else {
        this.offset += 8;
      }
      if (offset + length > data.length) {
        if (this.failOnCorruptedImage) {
          throw new Error(
            "Invalid box length in JPX stream: " + (offset + length) + ", stream size: " + data.length
          );
        }
        return null;
      }
      const box = {
        type,
        length,
        data: data.subarray(this.offset, this.offset + length - (this.offset - offset))
      };
      this.offset += length - (this.offset - offset);
      return box;
    }
  };
  var JpxCodestreamContext = class {
    constructor(data, start, end) {
      this.data = data;
      this.start = start;
      this.end = end;
      this.offset = start;
    }
    readMarker() {
      const data = this.data;
      const offset = this.offset;
      if (offset + 2 > this.end) {
        return 65535;
      }
      const marker = data[offset] << 8 | data[offset + 1];
      this.offset += 2;
      return marker;
    }
    readUint16() {
      const data = this.data;
      const offset = this.offset;
      if (offset + 2 > this.end) {
        return 65535;
      }
      const uint16 = data[offset] << 8 | data[offset + 1];
      this.offset += 2;
      return uint16;
    }
  };
  var JpxSiz = class {
    constructor(data, offset, length) {
      this.data = data;
      this.offset = offset;
      this.length = length;
      this.Rsis = this.readUint16();
      this.Xsiz = this.readUint32();
      this.Ysiz = this.readUint32();
      this.XOsiz = this.readUint32();
      this.YOsiz = this.readUint32();
      this.XTsiz = this.readUint32();
      this.YTsiz = this.readUint32();
      this.XTOsiz = this.readUint32();
      this.YTOsiz = this.readUint32();
      this.Csiz = this.readUint16();
      this.Ssiz = [];
      this.XRsiz = [];
      this.YRsiz = [];
      for (let i = 0; i < this.Csiz; i++) {
        this.Ssiz.push(this.readUint8());
        this.XRsiz.push(this.readUint8());
        this.YRsiz.push(this.readUint8());
      }
    }
    readUint8() {
      return this.data[this.offset++];
    }
    readUint16() {
      const data = this.data;
      const offset = this.offset;
      const uint16 = data[offset] << 8 | data[offset + 1];
      this.offset += 2;
      return uint16;
    }
    readUint32() {
      const data = this.data;
      const offset = this.offset;
      const uint32 = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
      this.offset += 4;
      return uint32;
    }
  };

  // src/core/jbig2.js
  var Jbig2Image = function Jbig2ImageClosure() {
    function ContextCache() {}
    ContextCache.prototype = {
      getContexts(id) {
        if (id in this) {
          return this[id];
        }
        return this[id] = [];
      }
    };
    function DecodingContext(data, start, end) {
      this.data = data;
      this.start = start;
      this.end = end;
      this.contextCache = new ContextCache();
    }
    DecodingContext.prototype = {
      get decoder() {
        if (!this._decoder) {
          this._decoder = new ArithmeticDecoder(this.data, this.start, this.end);
        }
        return this._decoder;
      },
      readSegmentHeader() {
        const segmentHeader = {};
        const data = this.data;
        segmentHeader.number = data[0] << 24 | data[1] << 16 | data[2] << 8 | data[3];
        const flags = data[4];
        const type = flags & 63;
        if (type < 0 || type >= 79) {
          throw new Error("Invalid segment type: " + type);
        }
        segmentHeader.type = type;
        segmentHeader.typeName = Jbig2Image.SegmentTypes[type] || "unknown";
        segmentHeader.deferredNonRetain = !!(flags & 128);
        const pageAssociationFieldSize = !!(flags & 64);
        let offset = 5;
        let pageAssociation;
        if (pageAssociationFieldSize) {
          pageAssociation = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
          offset += 4;
        } else {
          pageAssociation = data[offset++];
        }
        segmentHeader.pageAssociation = pageAssociation;
        if (segmentHeader.deferredNonRetain) {
          return segmentHeader;
        }
        let referredToCount = data[offset] >> 5;
        let referredToSegmentNumbers = [];
        offset++;
        if (referredToCount === 7) {
          referredToCount = (data[offset - 1] & 31) << 32 | data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
          offset += 4;
          let i = 0;
          while (i < referredToCount) {
            const number = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
            referredToSegmentNumbers.push(number);
            offset += 4;
            i++;
          }
        } else {
          const number = segmentHeader.number;
          let i = 0;
          while (i < referredToCount) {
            let referredToSegmentNumber;
            if (number <= 256) {
              referredToSegmentNumber = data[offset++];
            } else if (number <= 65536) {
              referredToSegmentNumber = data[offset] << 8 | data[offset + 1];
              offset += 2;
            } else {
              referredToSegmentNumber = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
              offset += 4;
            }
            referredToSegmentNumbers.push(referredToSegmentNumber);
            i++;
          }
        }
        segmentHeader.referredTo = referredToSegmentNumbers;
        let curOffset = offset;
        const dataLength = data[curOffset] << 24 | data[curOffset + 1] << 16 | data[curOffset + 2] << 8 | data[curOffset + 3];
        curOffset += 4;
        this.start = curOffset;
        segmentHeader.dataLength = dataLength;
        return segmentHeader;
      }
    };
    function decodeInteger(context, S) {
      const decoder = context.decoder;
      const contexts = context.contextCache.getContexts(S);
      const sign = decoder.decode(contexts, 0);
      let value = 0, prev = 1;
      while (true) {
        if (decoder.decode(contexts, prev)) {
          prev = (prev < 256 ? prev << 1 | 1 : (prev << 1 | 1) & 511 | 256) & 511;
        } else {
          prev = prev < 256 ? prev << 1 : (prev << 1) & 511;
        }
        if (prev >= 512) {
          break;
        }
        value = value << 1 | decoder.decode(contexts, prev);
      }
      value += decoder.decode(contexts, prev);
      return sign === 0 ? value : value > 0 ? -value : 0;
    }
    const IAID_stats = [
      1,
      4,
      16,
      65536
    ];
    function decodeIAID(context, symCodeLen) {
      const decoder = context.decoder;
      const contexts = context.contextCache.getContexts("IAID");
      let val = 0;
      for (let i = 0; i < symCodeLen; i++) {
        const bit = decoder.decode(contexts, val);
        val = (val << 1 | bit) + IAID_stats[bit];
      }
      return val - IAID_stats[0];
    }
    function ArithmeticDecoder(data, start, end) {
      this.data = data;
      this.bp = start;
      this.end = end;
      this.ch = 0;
      this.cl = 0;
      this.byteIn();
      this.ch = this.cl << 8 | this.byteIn();
      this.cl = this.ch & 65535;
      this.ch = this.ch >> 16 & 65535;
    }
    ArithmeticDecoder.prototype = {
      byteIn() {
        if (this.bp >= this.end) {
          return 255;
        }
        let b = this.data[this.bp++];
        if (b === 255) {
          const b2 = this.data[this.bp++];
          if (b2 > 143) {
            this.bp--;
          } else {
            b = 255;
            this.bp--;
          }
        }
        return b;
      },
      decode(contexts, i) {
        const qe = contexts[i] >> 8;
        const mps = contexts[i] & 1;
        this.ch -= qe;
        let d;
        if (this.cl < this.ch) {
          if ((this.cl ^ 65535) < this.ch) {
            d = mps;
            this.renorm();
          } else {
            d = mps ^ 1;
            this.renorm();
          }
        } else {
          this.cl -= this.ch;
          if (this.ch < qe) {
            d = mps;
            contexts[i] = mps ? contexts[i] & 65278 | (qe << 1) + 256 : qe << 1 | mps & 1;
            this.renorm();
          } else {
            d = mps ^ 1;
            this.ch = qe;
            this.renorm();
          }
        }
        return d;
      },
      renorm() {
        do {
          this.cl = this.cl << 8 | this.byteIn();
          this.ch = this.ch << 8 | this.byteIn();
        } while (this.ch === 0);
      }
    };
    function HuffmanDecoder(data, start, end) {
      this.data = data;
      this.offset = start;
    }
    HuffmanDecoder.prototype = {
      read() {
        throw new Error("Not implemented");
      }
    };
    function MMRDecoder(data, start, end) {
      this.data = data;
      this.offset = start;
    }
    MMRDecoder.prototype = {
      read() {
        throw new Error("Not implemented");
      }
    };
    function Jbig2Image() {
      this.failOnCorruptedImage = false;
    }
    Jbig2Image.prototype = {
      parse(data) {
        let i, j;
        this.data = data;
        const fileHeader = this.fileHeader = this.readFileHeader();
        this.segments = [];
        this.pages = [];
        this.globals = [];
        const segmentCount = fileHeader.numberOfSegments;
        let segmentNumber = 0;
        const dataEnd = data.length;
        let offset = fileHeader.headerSize;
        while (segmentNumber < segmentCount && offset < dataEnd) {
          const segment = this.readSegment(offset);
          segmentNumber = segment.number;
          if (!segment) {
            this.handleCorruptedImage(
              `segment #${segmentNumber} is not read at offset ${offset}`
            );
            break;
          }
          if (segment.type === 51) {
            this.parsePages();
            return;
          }
          offset += segment.headerSize + segment.dataLength;
          if (segment.pageAssociation > fileHeader.numberOfPages) {
            if (segment.type === 48) {
              this.segments.push(segment);
              continue;
            }
            this.handleCorruptedImage(
              `segment #${segmentNumber} with page association ${segment.pageAssociation} is found, but file header has ${fileHeader.numberOfPages} pages`
            );
          }
          if (segment.pageAssociation === 0) {
            this.globals.push(segment);
          } else {
            const pageInfo = this.pages[segment.pageAssociation - 1] || (this.pages[segment.pageAssociation - 1] = {
              segments: [],
              pageNumber: segment.pageAssociation
            });
            pageInfo.segments.push(segment);
          }
          this.segments.push(segment);
        }
        if (segmentCount !== this.segments.length) {
          this.handleCorruptedImage(
            `segment count is not matching: ${segmentCount} vs ${this.segments.length}`
          );
        }
        this.parsePages();
      },
      getPage(pageNumber) {
        this.parsePages();
        if (this.width === undefined) {
          const pageInfo = this.pages[pageNumber - 1];
          this.width = pageInfo.width;
          this.height = pageInfo.height;
        }
        return this.getData(pageNumber);
      },
      parsePages() {
        if (this.pagesParsed) {
          return;
        }
        this.pagesParsed = true;
        for (let i = 0; i < this.globals.length; i++) {
          this.processSegment(this.globals[i]);
        }
        for (let i = 0; i < this.pages.length; i++) {
          const pageInfo = this.pages[i];
          if (!pageInfo) {
            continue;
          }
          for (let j = 0; j < pageInfo.segments.length; j++) {
            this.processSegment(pageInfo.segments[j]);
          }
        }
      },
      getData(pageNumber) {
        if (!this.images) {
          this.images = [];
        }
        if (this.images[pageNumber]) {
          return this.images[pageNumber];
        }
        const pageInfo = this.pages[pageNumber - 1];
        if (!pageInfo) {
          this.handleCorruptedImage(`invalid page number ${pageNumber}`);
          return null;
        }
        const width = pageInfo.width, height = pageInfo.height;
        const bitpacked = new Uint8Array(width * height);
        const data = pageInfo.data;
        const dataLength = data.length;
        const bitpackedLength = bitpacked.length;
        for (let i = 0; i < dataLength; i++) {
          const mask = data[i];
          const offset = i * 8;
          if (offset >= bitpackedLength) {
            break;
          }
          for (let j = 0; j
          < 8; j++) {
            if (mask & 1 << 7 - j) {
              bitpacked[offset + j] = 255;
            }
          }
        }
        this.images[pageNumber] = bitpacked;
        return bitpacked;
      },
      readFileHeader() {
        const data = this.data;
        if (data[0] !== 151 || data[1] !== 74 || data[2] !== 66 || data[3] !== 50 || data[4] !== 13 || data[5] !== 10 || data[6] !== 26 || data[7] !== 10) {
          this.handleCorruptedImage("Invalid file header");
        }
        const fileHeader = {};
        const flags = data[8];
        fileHeader.randomAccess = !(flags & 1);
        fileHeader.sequential = !!(flags & 1);
        fileHeader.numberOfPagesKnown = !(flags & 2);
        const pages = data[9] << 24 | data[10] << 16 | data[11] << 8 | data[12];
        fileHeader.numberOfPages = fileHeader.numberOfPagesKnown ? pages : 4294967295;
        let offset = 13;
        if (flags & 4) {
          fileHeader.numberOfSegments = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
          offset += 4;
        } else {
          fileHeader.numberOfSegments = 0;
        }
        fileHeader.headerSize = offset;
        return fileHeader;
      },
      readSegment(start) {
        const data = this.data;
        const segment = {};
        segment.number = data[start] << 24 | data[start + 1] << 16 | data[start + 2] << 8 | data[start + 3];
        const flags = data[start + 4];
        const type = flags & 63;
        if (type < 0 || type >= 79) {
          throw new Error("Invalid segment type: " + type);
        }
        segment.type = type;
        segment.typeName = Jbig2Image.SegmentTypes[type] || "unknown";
        segment.deferredNonRetain = !!(flags & 128);
        const pageAssociationFieldSize = !!(flags & 64);
        let offset = start + 5;
        let pageAssociation;
        if (pageAssociationFieldSize) {
          pageAssociation = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
          offset += 4;
        } else {
          pageAssociation = data[offset++];
        }
        segment.pageAssociation = pageAssociation;
        let referredToCount = data[offset] >> 5;
        let referredToSegmentNumbers = [];
        offset++;
        const segmentNumberSize = segment.number <= 255 ? 1 : segment.number <= 65535 ? 2 : 4;
        if (referredToCount < 7) {
          for (let i = 0; i < referredToCount; i++) {
            const referredToSegmentNumber = segmentNumberSize === 1 ? data[offset] : segmentNumberSize === 2 ? data[offset] << 8 | data[offset + 1] : data[
            offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
            referredToSegmentNumbers.push(referredToSegmentNumber);
            offset += segmentNumberSize;
          }
        } else {
          referredToCount = (data[offset - 1] & 31) << 24 | data[offset] << 16 | data[offset + 1] << 8 | data[offset + 2];
          offset += 3;
          let i = 0;
          let bytesRead = 0;
          while (i < referredToCount) {
            const referredToSegmentNumber = segmentNumberSize === 1 ? data[offset + bytesRead] : segmentNumberSize === 2 ? data[offset + bytesRead] << 8 |
            data[offset + bytesRead + 1] : data[offset + bytesRead] << 24 | data[offset + bytesRead + 1] << 16 | data[offset + bytesRead + 2] << 8 | data[offset +
            bytesRead + 3];
            referredToSegmentNumbers.push(referredToSegmentNumber);
            bytesRead += segmentNumberSize;
            i++;
          }
          offset += bytesRead;
        }
        segment.referredTo = referredToSegmentNumbers;
        const dataLength = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
        offset += 4;
        segment.headerSize = offset - start;
        segment.dataLength = dataLength;
        segment.data = data.subarray(offset, offset + dataLength);
        return segment;
      },
      getSegment(number) {
        for (let i = 0; i < this.segments.length; i++) {
          if (this.segments[i].number === number) {
            return this.segments[i];
          }
        }
        return null;
      },
      processSegment(segment) {
        let bit, i, j, defaultPixel;
        switch (segment.type) {
          case 0:
            let dictionary = this.processSegment(this.getSegment(segment.referredTo[0]));
            if (!dictionary) {
              break;
            }
            const newSymbols = [];
            const newSymbolsLength = dictionary.length;
            const data = segment.data;
            let offset = 0;
            const numberOfNewSymbols = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
            offset += 4;
            const numberOfExportedSymbols = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
            offset += 4;
            let nt, ht, wt, totalHeight;
            let dh, dw, o, totalWidth, remaining, currentHeight;
            let k, n;
            for (k = 0; k < numberOfNewSymbols; k++) {
              dh = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
              offset += 4;
              dw = data[offset] << 24 | data[offset + 1] << 16 | data[offset + 2] << 8 | data[offset + 3];
              offset += 4;
              newSymbols.push({
                h: dh,
                w: dw
              });
            }
            const context = new DecodingContext(data, offset);
            const decoder = context.decoder;
            const huffman = false;
            let huffmanTables;
            const flags = decoder.decode(null, 0) << 1 | decoder.decode(null, 0);
            if (flags & 1) {
              this.handleCorruptedImage("symbol refinement unsupported");
            } else if (huffman && (flags >> 1 & 1)) {
              this.handleCorruptedImage("symbol refinement unsupported");
            } else if (!huffman) {
              const contexts = context.contextCache.getContexts("GB");
              for (k = 0; k < numberOfNewSymbols; k++) {
                nt = dictionary.length + k;
                ht = newSymbols[k].h;
                wt = newSymbols[k].w;
                const bits = new Uint8Array(wt * ht);
                let x = 0, y = 0, bit = 0;
                for (i = 0; i < ht; i++) {
                  for (j = 0; j < wt; j++) {
                    const con = (y > 0 && bits[y - 1, x] || 0) << 4 | (x > 0 && bits[y, x - 1] || 0) << 3 | (x > 0 && y > 0 && bits[y - 1, x - 1] || 0) << 2 | (
                    x + 1 < wt && y > 0 && bits[y - 1, x + 1] || 0) << 1 | (x > 0 && i + 1 < ht && bits[y, x - 1] || 0);
                    bit = decoder.decode(contexts, con);
                    bits[y * wt + x] = bit;
                    x++;
                  }
                  y++;
                }
                newSymbols[k].data = bits;
              }
            }
            for (k = 0; k < numberOfNewSymbols; k++) {
              dictionary.push(newSymbols[k]);
            }
            return dictionary;
          case 4:
            break;
          case 6:
          case 7:
            const textRegion = {};
            const data2 = segment.data;
            const view = new DataView(data2.buffer, data2.byteOffset, data2.byteLength);
            textRegion.w = view.getUint32(0, false);
            textRegion.h = view.getUint32(4, false);
            textRegion.x = view.getUint32(8, false);
            textRegion.y = view.getUint32(12, false);
            const regionFlags = view.getUint8(16);
            textRegion.combOp = regionFlags & 3;
            textRegion.orientation = regionFlags >> 2 & 3;
            textRegion.huffman = !!(regionFlags & 16);
            textRegion.refine = !!(regionFlags & 32);
            textRegion.logStripes = regionFlags >> 6 & 3;
            textRegion.stripes = 1 << textRegion.logStripes;
            const symbolFlags = view.getUint16(17, false);
            textRegion.defPixel = symbolFlags & 1;
            textRegion.combOp2 = symbolFlags >> 1 & 3;
            textRegion.useDefPixel = !!(symbolFlags & 8);
            textRegion.templated = symbolFlags >> 4 & 1;
            textRegion.refCorner = symbolFlags >> 5 & 3;
            textRegion.transposed = !!(symbolFlags & 64);
            const numInstances = view.getUint32(19, false);
            const symbolCodeLen = 4;
            const symbolIds = [];
            const referredTo = segment.referredTo;
            let symbols = [];
            for (i = 0; i < referredTo.length; i++) {
              const seg = this.getSegment(referredTo[i]);
              const processed = this.processSegment(seg);
              if (processed) {
                symbols = symbols.concat(processed);
              }
            }
            const context2 = new DecodingContext(data2, 23);
            const decoder2 = context2.decoder;
            const huffman2 = textRegion.huffman;
            if (huffman2) {
              this.handleCorruptedImage("huffman is not supported");
              break;
            }
            const genericRegionStats = context2.contextCache.getContexts("GR");
            const refinementRegionStats = context2.contextCache.getContexts("RR");
            const textRegionHuffmanFlags = huffman2 ? data2[context2.start] << 8 | data2[context2.start + 1] : 0;
            if (huffman2) {
              context2.start += 2;
            }
            const pageInfo2 = this.pages[segment.pageAssociation - 1];
            if (!pageInfo2.data) {
              pageInfo2.data = new Uint8Array(pageInfo2.width * pageInfo2.height);
            }
            const pageData = pageInfo2.data;
            const pageWidth = pageInfo2.width;
            let t, dt, tt;
            let s = 0, ds = 0, tfs = 0, tds = 0;
            let x = 0, y = 0;
            let currentStripe = 0;
            for (i = 0; i < numInstances; i++) {
              dt = textRegion.stripes > 1 ? decodeInteger(context2, "IADT") : 0;
              t += dt;
              if (textRegion.huffman) {
                this.handleCorruptedImage("huffman is not supported");
                break;
              } else {
                ds = decodeInteger(context2, "IADS");
                s += ds;
                tfs = decodeInteger(context2, "IAFS");
                tds = decodeInteger(context2, "IADS");
              }
              const instanceSymbols = [];
              let currentT = 0, totalT = 0, currentS = 0;
              while (totalT < s) {
                dt = decodeInteger(context2, "IADT");
                totalT += dt;
              }
              const symId = decodeIAID(context2, symbolCodeLen);
              const symbol = symbols[symId];
              const w = symbol.w;
              const h = symbol.h;
              if (textRegion.combOp === 0) {
                for (j = 0; j < h; j++) {
                  for (k = 0; k < w; k++) {
                    bit = symbol.data[j * w + k];
                    if (bit) {
                      pageData[(y + j) * pageWidth + x + k] = 255;
                    }
                  }
                }
              } else {
                this.handleCorruptedImage(
                  "unsupported combOp " + textRegion.combOp
                );
              }
              x += w + tds;
            }
            break;
          case 16:
          case 20:
          case 22:
          case 23:
            const patternDictionary = {};
            const data3 = segment.data;
            const patternFlags = data3[0];
            patternDictionary.mmr = !!(patternFlags & 1);
            patternDictionary.template = patternFlags >> 1 & 3;
            patternDictionary.patterns = [];
            if (!patternDictionary.mmr) {
              this.handleCorruptedImage("JBIG2 soft-decoding not supported");
            }
            const patternsCount = data3[1] << 16 | data3[2] << 8 | data3[3];
            let offset2 = 4;
            const mmr = new MMRDecoder(data3, offset2);
            for (i = 0; i < patternsCount; i++) {
              patternDictionary.patterns.push(mmr.read());
            }
            return patternDictionary;
          case 36:
            const profile = {};
            const data4 = segment.data;
            const size = data4[0] << 24 | data4[1] << 16 | data4[2] << 8 | data4[3];
            if (size !== data4.length - 4) {
              this.handleCorruptedImage("invalid data size for profile");
            }
            profile.data = data4.subarray(4, size + 4);
            return profile;
          case 38:
          case 39:
            const regionInfo = {};
            const data5 = segment.data;
            const view2 = new DataView(data5.buffer, data5.byteOffset, data5.byteLength);
            regionInfo.w = view2.getUint32(0, false);
            regionInfo.h = view2.getUint32(4, false);
            regionInfo.x = view2.getUint32(8, false);
            regionInfo.y = view2.getUint32(12, false);
            const combinations = view2.getUint8(16);
            regionInfo.combOp = combinations & 7;
            const flags2 = view2.getUint8(17);
            const templateId = flags2 & 15;
            const genericRegionStats2 = context.contextCache.getContexts("GB");
            const pageInfo3 = this.pages[segment.pageAssociation - 1];
            if (!pageInfo3.data) {
              pageInfo3.data = new Uint8Array(pageInfo3.width * pageInfo3.height);
            }
            const pageData2 = pageInfo3.data;
            const pageWidth2 = pageInfo3.width;
            const mmr2 = !!(flags2 & 16);
            if (mmr2) {
              this.handleCorruptedImage("mmr is not supported");
              break;
            }
            const context3 = new DecodingContext(data5, 18);
            const decoder3 = context3.decoder;
            let contexts;
            if (templateId === 0) {
              contexts = [
                genericRegionStats2[1],
                genericRegionStats2[2],
                genericRegionStats2[3],
                genericRegionStats2[4]
              ];
            } else {
              this.handleCorruptedImage("template is not supported");
              break;
            }
            const line = new Uint8Array(regionInfo.w);
            defaultPixel = 0;
            let contextLabel, i2;
            for (i = 0; i < regionInfo.h; i++) {
              if (mmr2) {
                this.handleCorruptedImage("mmr is not supported");
              }
              for (j = 0; j < regionInfo.w; j++) {
                if (templateId === 0) {
                  contextLabel = pageData2[(regionInfo.y + i - 2) * pageWidth2 + (regionInfo.x + j)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i - 2) * pageWidth2 + (regionInfo.x + j + 1)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i - 1) * pageWidth2 + (regionInfo.x + j - 2)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i - 1) * pageWidth2 + (regionInfo.x + j - 1)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i - 1) * pageWidth2 + (regionInfo.x + j)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i - 1) * pageWidth2 + (regionInfo.x + j + 1)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i - 1) * pageWidth2 + (regionInfo.x + j + 2)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i) * pageWidth2 + (regionInfo.x + j - 2)];
                  contextLabel = contextLabel << 1 | pageData2[(regionInfo.y + i) * pageWidth2 + (regionInfo.x + j - 1)];
                } else {
                  this.handleCorruptedImage("template is not supported");
                }
                bit = decoder3.decode(genericRegionStats2, contextLabel);
                pageData2[(regionInfo.y + i) * pageWidth2 + regionInfo.x + j] = bit;
              }
            }
            break;
          case 48:
            const pageInfo4 = this.pages[segment.pageAssociation - 1] || (this.pages[segment.pageAssociation - 1] = {
              segments: [],
              pageNumber: segment.pageAssociation
            });
            if (pageInfo4.width && pageInfo4.width !== segment.data[0]) {
              this.handleCorruptedImage(
                `page width is not matching: ${pageInfo4.width} vs ${segment.data[0]}`
              );
            }
            if (pageInfo4.height && pageInfo4.height !== segment.data[1]) {
              this.handleCorruptedImage(
                `page height is not matching: ${pageInfo4.height} vs ${segment.data[1]}`
              );
            }
            const data6 = segment.data;
            const view3 = new DataView(data6.buffer, data6.byteOffset, data6.byteLength);
            pageInfo4.width = view3.getUint32(0, false);
            pageInfo4.height = view3.getUint32(4, false);
            pageInfo4.resX = view3.getUint32(8, false);
            pageInfo4.resY = view3.getUint32(12, false);
            const flags3 = view3.getUint8(16);
            pageInfo4.lossless = !!(flags3 & 1);
            pageInfo4.mayContainRefinements = !!(flags3 & 2);
            pageInfo4.defaultPixel = flags3 >> 2 & 1;
            pageInfo4.combOp = flags3 >> 3 & 3;
            const striping = view3.getUint16(17, false);
            pageInfo4.stripes = 1 << (striping & 3);
            break;
          case 49:
            break;
          case 50:
            break;
          case 52:
            break;
          case 53:
            this.handleCorruptedImage("Color space is not supported");
            break;
          case 62:
            break;
          default:
            this.handleCorruptedImage(
              `segment type #${segment.type} is not supported`
            );
        }
        return null;
      },
      handleCorruptedImage(msg) {
        if (this.failOnCorruptedImage) {
          throw new Error(msg);
        } else {
          warn(msg);
        }
      }
    };
    Jbig2Image.SegmentTypes = [
      "SymbolDictionary",
      null,
      null,
      null,
      "IntermediateTextRegion",
      null,
      "ImmediateTextRegion",
      "ImmediateLosslessTextRegion",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      "PatternDictionary",
      null,
      null,
      null,
      "IntermediateHalftoneRegion",
      null,
      "ImmediateHalftoneRegion",
      "ImmediateLosslessHalftoneRegion",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      "IntermediateGenericRegion",
      null,
      "ImmediateGenericRegion",
      "ImmediateLosslessGenericRegion",
      "IntermediateGenericRefinementRegion",
      null,
      "ImmediateGenericRefinementRegion",
      "ImmediateLosslessGenericRefinementRegion",
      null,
      null,
      null,
      null,
      "PageInformation",
      "EndOfPage",
      "EndOfStripe",
      "EndOfFile",
      "Profiles",
      "Tables",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      "Extension"
    ];
    return Jbig2Image;
  }();

  // src/core/arithmetic_decoder.js
  var ArithmeticDecoder = class {
    constructor(data, start, end) {
      this.data = data;
      this.bp = start;
      this.end = end;
      this.range = 510;
      this.value = 0;
      for (let i = 0; i < 4; i++) {
        this.value = this.value << 8 | this.readByte();
      }
    }
    readByte() {
      if (this.bp >= this.end) {
        return 255;
      }
      return this.data[this.bp++];
    }
    decode() {
      let bit;
      const rangeSplit = this.range >> 1;
      this.range -= rangeSplit;
      if (this.value >= rangeSplit) {
        this.value -= rangeSplit;
        bit = 1;
      } else {
        bit = 0;
      }
      while (this.range < 256) {
        this.range <<= 1;
        this.value = this.value << 8 | this.readByte();
      }
      return bit;
    }
  };

  // src/core/ccitt.js
  var ccittFaxDecode = function ccittFaxDecode(data, white) {
    let result = "";
    let i = 0, j;
    while (i < data.length) {
      let code = data[i++];
      if (code < 64) {
        result += String.fromCharCode(white);
        for (j = 1; j < code; j++) {
          result += String.fromCharCode(white);
        }
        white = 1 - white;
      } else {
        switch (code) {
          case 128:
            result += String.fromCharCode(white);
            break;
          case 64:
            result += String.fromCharCode(1 - white);
            break;
          default:
            const count = code - 64;
            for (j = 0; j < count; j++) {
              result += String.fromCharCode(white);
            }
        }
      }
    }
    return stringToBytes(result);
  };
  function twoDDecode(data, width, height, k, blackIs1) {
    const out = new Uint8Array(width * height);
    let outOffset = 0;
    const a0 = 0;
    const refLine = new Uint8Array(width);
    for (let i = 0; i < width; i++) {
      refLine[i] = 1;
    }
    for (let j = 0; j < height; j++) {
      let a1 = 0;
      const currentLine = new Uint8Array(width);
      while (a1 < width) {
        const p = data[outOffset++];
        switch (p) {
          case 1:
            a1++;
            while (a1 < width && data[outOffset] !== 1) {
              a1++;
              outOffset++;
            }
            outOffset++;
            break;
          case 2:
            a1 += 2;
            break;
          case 3:
            a1 += 3;
            break;
          case 0:
            let b1 = a1;
            while (b1 < width && refLine[b1] === (blackIs1 ? 1 : 0)) {
              b1++;
            }
            let b2 = b1;
            while (b2 < width && refLine[b2] === (blackIs1 ? 0 : 1)) {
              b2++;
            }
            for (let k2 = a1; k2 < b2; k2++) {
              currentLine[k2] = blackIs1 ? 0 : 1;
            }
            a1 = b2;
            break;
          case 4:
            out[outOffset] = out[outOffset] << 4 | data[outOffset + 1] & 15;
            outOffset += 2;
            break;
        }
      }
    }
    return out;
  }
  var T4_DECODE_1D = new Uint32Array([
    13,
    64,
    14,
    192,
    8,
    448,
    9,
    448,
    12,
    32,
    12,
    48,
    12,
    16,
    12,
    17,
    13,
    0,
    13,
    1,
    7,
    896,
    7,
    960,
    7,
    832,
    7,
    1024,
    8,
    576,
    8,
    704,
    8,
    640,
    9,
    512,
    9,
    640,
    9,
    768,
    10,
    512,
    10,
    576,
    10,
    640,
    10,
    704,
    11,
    512,
    11,
    576,
    11,
    640,
    11,
    704,
    11,
    768,
    11,
    832,
    12,
    832,
    12,
    896,
    12,
    960,
    12,
    1024,
    6,
    1280,
    6,
    1344,
    6,
    1408,
    5,
    1792,
    5,
    1920,
    7,
    1536,
    7,
    1600,
    4,
    256,
    4,
    320,
    4,
    384,
    4,
    448,
    3,
    512,
    3,
    576,
    3,
    640,
    3,
    704,
    2,
    768,
    2,
    832,
    2,
    896,
    2,
    960,
    2,
    1024,
    2,
    1088,
    2,
    1152,
    2,
    1216,
    4,
    1280,
    4,
    1344,
    4,
    1408,
    4,
    1472,
    4,
    1536,
    4,
    1600,
    4,
    1664,
    4,
    1728,
    5,
    1728,
    6,
    1792,
    6,
    1856,
    7,
    1984,
    7,
    2048,
    8,
    2048,
    8,
    2112,
    9,
    2176,
    9,
    2240,
    9,
    2304,
    9,
    2368,
    9,
    2432,
    9,
    2496,
    10,
    2560,
    10,
    2624,
    10,
    2688,
    10,
    2752,
    11,
    2816,
    11,
    2880,
    11,
    2944,
    11,
    3008,
    11,
    3072,
    11,
    3136,
    11,
    3200,
    11,
    3264,
    11,
    3328,
    11,
    3392,
    11,
    3456,
    11,
    3520,
    12,
    3584,
    12,
    3648,
    12,
    3712,
    12,
    3776,
    12,
    3840,
    12,
    3904,
    12,
    3968,
    12,
    4032,
    12,
    4096,
    12,
    4160,
    12,
    4224,
    12,
    4288,
    12,
    4352,
    12,
    4416,
    12,
    4480,
    12,
    4544,
    12,
    4608,
    12,
    4672,
    12,
    4736,
    12,
    4800,
    12,
    4864,
    12,
    4928,
    12,
    4992,
    12,
    5056,
    12,
    5120,
    12,
    5184,
    12,
    5248,
    12,
    5312,
    12,
    5376,
    12,
    5440,
    12,
    5504,
    12,
    5568,
    12,
    5632,
    12,
    5696,
    12,
    5760,
    12,
    5824,
    12,
    5888,
    12,
    5952,
    12,
    6016,
    12,
    6080,
    12,
    6144,
    12,
    6208,
    12,
    6272,
    12,
    6336,
    1,
    2560,
    1,
    4096,
    1,
    0,
    0,
    0
  ]);
  var T6_DECODE_1D = T4_DECODE_1D;
  var T4_DECODE_2D = new Uint32Array([
    1,
    0,
    3,
    64,
    2,
    128,
    2,
    192,
    3,
    192,
    3,
    128,
    1,
    192,
    1,
    128,
    4,
    320,
    5,
    320,
    6,
    320,
    7,
    320,
    4,
    384,
    5,
    384,
    6,
    384,
    7,
    384,
    6,
    256,
    7,
    256,
    1,
    256,
    1,
    320,
    1,
    384,
    1,
    448,
    1,
    512,
    1,
    576,
    1,
    640,
    0,
    0
  ]);
  function decode1D(data, width, blackIs1) {
    const out = new Uint8Array(width);
    const decoder = new ArithmeticDecoder(data, 0, data.length);
    let runLength = 0, i = 0;
    let color = blackIs1 ? 0 : 1;
    const eol = {};
    while (i < width) {
      let code = T4_DECODE_1D;
      let j = 0;
      while (true) {
        let bit = decoder.decode();
        let entry = code[j + bit];
        if (entry & 4096) {
          entry &= 4095;
          j = entry;
        } else {
          runLength += entry & 63;
          code = code[j + 2 + bit];
          if (code === eol) {
            i = width;
          }
          break;
        }
      }
      if (runLength > 0) {
        if (color) {
          out.fill(255, i, i + runLength);
        }
        i += runLength;
        runLength = 0;
      }
      color = 1 - color;
    }
    return out;
  }
  function CCITTFaxDecoder(data, encoding, width, height, params) {
    this.data = data;
    this.encoding = encoding;
    this.width = width;
    this.height = height;
    this.blackIs1 = params.blackIs1 === true;
    this.k = params.k === undefined ? 0 : params.k;
  }
  CCITTFaxDecoder.prototype = {
    decode() {
      const data = this.data;
      const encoding = this.encoding;
      const fullDecode = this.k === 0;
      if (fullDecode && encoding === 0) {
        return ccittFaxDecode(data, this.blackIs1 ? 0 : 1);
      }
      const out = new Uint8Array(this.width * this.height);
      const decoder = new ArithmeticDecoder(data, 0, data.length);
      let runLength = 0;
      let i = 0;
      let color = this.blackIs1 ? 0 : 1;
      let changingElements = null;
      let referenceElements = null;
      if (this.k > 0) {
        changingElements = new Uint32Array(this.width);
        referenceElements = new Uint32Array(this.width);
        for (let j = 0; j < this.width; j++) {
          referenceElements[j] = this.blackIs1 ? 0 : 1;
        }
      }
      for (let j = 0; j < this.height; j++) {
        if (this.k > 0 && j % this.k === 0) {
          const line = decode1D(data.subarray(i), this.width, this.blackIs1);
          out.set(line, j * this.width);
          i += line.byteLength;
          for (let k2 = 0; k2 < this.width; k2++) {
            referenceElements[k2] = line[k2];
          }
        } else {
          let a0 = 0;
          let a1 = 0;
          let a2 = 0;
          let b1 = 0;
          let b2 = 0;
          while (a0 < this.width) {
            const mode = T4_DECODE_2D[decoder.decode() << 1 | decoder.decode()];
            switch (mode) {
              case 0:
                b1 = referenceElements[a0] === (this.blackIs1 ? 1 : 0) ? a0 : a0 + 1;
                while (b1 < this.width && referenceElements[b1] === (this.blackIs1 ? 1 : 0)) {
                  b1++;
                }
                b2 = b1;
                while (b2 < this.width && referenceElements[b2] === (this.blackIs1 ? 0 : 1)) {
                  b2++;
                }
                a1 = b2;
                for (let k2 = a0; k2 < a1; k2++) {
                  out[j * this.width + k2] = this.blackIs1 ? 1 : 0;
                }
                a0 = a1;
                break;
              case 1:
                a1 = a0 + T4_DECODE_1D[decoder.decode() << 1 | decoder.decode()] & 63;
                if (a1 > this.width) {
                  a1 = this.width;
                }
                for (let k2 = a0; k2 < a1; k2++) {
                  out[j * this.width + k2] = this.blackIs1 ? 1 : 0;
                }
                a0 = a1;
                a1 = a0 + T4_DECODE_1D[decoder.decode() << 1 | decoder.decode()] & 63;
                if (a1 > this.width) {
                  a1 = this.width;
                }
                for (let k2 = a0; k2 < a1; k2++) {
                  out[j * this.width + k2] = this.blackIs1 ? 0 : 1;
                }
                a0 = a1;
                break;
            }
          }
        }
      }
      return out;
    }
  };

  // src/core/crypto.js
  var ARC4 = class {
    constructor(key) {
      const keyLength = key.length;
      const S = new Uint8Array(256);
      for (let i = 0; i < 256; i++) {
        S[i] = i;
      }
      let j = 0;
      for (let i = 0; i < 256; i++) {
        j = j + S[i] + key[i % keyLength] & 255;
        const tmp = S[i];
        S[i] = S[j];
        S[j] = tmp;
      }
      this.S = S;
      this.i = 0;
      this.j = 0;
    }
    cipher(data) {
      const S = this.S;
      let i = this.i, j = this.j;
      const dataLength = data.length;
      for (let k = 0; k < dataLength; k++) {
        i = i + 1 & 255;
        j = j + S[i] & 255;
        const tmp = S[i];
        S[i] = S[j];
        S[j] = tmp;
        data[k] ^= S[S[i] + S[j] & 255];
      }
      this.i = i;
      this.j = j;
    }
  };
  var AES_DECRYPT_GCM = null;
  var AES_DECRYPT_CBC = null;
  async function ensureAES() {
    if (AES_DECRYPT_GCM) {
      return;
    }
    const [decGCM, decCBC] = await Promise.all([
      import(
        "./aes_gcm.js"
        /* webpackChunkName: "pdf.worker.core" */
      ).then((m) => m.AES_GCM_DECRYPT),
      import(
        "./aes_cbc.js"
        /* webpackChunkName: "pdf.worker.core" */
      ).then((m) => m.AES_CBC_DECRYPT)
    ]);
    AES_DECRYPT_GCM = decGCM;
    AES_DECRYPT_CBC = decCBC;
  }
  var State = {
    M: new Uint32Array(16),
    W: new Uint32Array(80),
    H: new Uint32Array(5),
    k: new Uint32Array([1518500249, 1859775393, 2400959708, 2840853838]),
    h: new Uint32Array([1732584193, 4023233417, 2562383102, 271733878, 3285377520])
  };
  var SHA1 = class {
    constructor() {
      this.S = State;
      this.h = this.S.h.slice(0);
      this.W = this.S.W.slice(0);
      this.pending_blocks = [];
      this.pending_blocks_length = 0;
      this.finished = false;
    }
    update(data) {
      if (this.finished) {
        throw new Error("SHA1 digest already called");
      }
      if (!isString(data)) {
        if (!data.BYTES_PER_ELEMENT && data.length) {
          data = new Uint8Array(data);
        } else if (data.byteLength) {
          data = new Uint8Array(data.buffer);
        } else {
          throw new Error("Bad data");
        }
      }
      const pending_blocks = this.pending_blocks;
      const pending_blocks_length = this.pending_blocks_length;
      let i = 0;
      const length = data.length;
      let new_pending_blocks_length = pending_blocks_length + length;
      if (typeof data === "string") {
        while (i < length) {
          if ((new_pending_blocks_length >> 2) - pending_blocks.length >= 1) {
            let j = pending_blocks.length * 4 - pending_blocks_length;
            new_pending_blocks_length = pending_blocks_length - j;
            while (j > 0) {
              const M = new Uint8Array(4);
              for (let k = 0; k < 4; k++) {
                if (i < length) {
                  M[k] = data.charCodeAt(i);
                  i++;
                }
              }
              pending_blocks.push(M[0] << 24 | M[1] << 16 | M[2] << 8 | M[3]);
              j--;
            }
          }
          if (i < length) {
            const M = new Uint8Array(4);
            for (let k = 0; k < 4; k++) {
              if (i < length) {
                M[k] = data.charCodeAt(i);
                i++;
              }
            }
            pending_blocks.push(M[0] << 24 | M[1] << 16 | M[2] << 8 | M[3]);
          }
        }
      } else {
        const chunk_size = 64 - pending_blocks_length % 64;
        if (new_pending_blocks_length >= 64) {
          if (chunk_size > 0) {
            const chunk = data.subarray(0, chunk_size);
            const M = new Uint8Array(pending_blocks_length % 64 + chunk.length);
            let k = 0;
            for (let j = Math.floor(pending_blocks_length / 4); j < pending_blocks.length; j++) {
              M[k++] = pending_blocks[j] >> 24 & 255;
              M[k++] = pending_blocks[j] >> 16 & 255;
              M[k++] = pending_blocks[j] >> 8 & 255;
              M[k++] = pending_blocks[j] & 255;
            }
            M.set(chunk, pending_blocks_length % 64);
            for (let j = 0; j < M.length; j += 4) {
              pending_blocks.push(M[j] << 24 | M[j + 1] << 16 | M[j + 2] << 8 | M[j + 3]);
            }
            i += chunk_size;
          }
          while (i + 64 <= length) {
            for (let k = 0; k < 16; k++) {
              pending_blocks.push(data[i] << 24 | data[i + 1] << 16 | data[i + 2] << 8 | data[i + 3]);
              i += 4;
            }
          }
        }
        let k = 0;
        const remaining = data.subarray(i);
        const M = new Uint8Array(remaining.length);
        M.set(remaining);
        for (let j = 0; j < M.length; j += 4) {
          pending_blocks.push(M[j] << 24 | M[j + 1] << 16 | M[j + 2] << 8 | M[j + 3]);
        }
      }
      this.pending_blocks_length = new_pending_blocks_length;
      this.pending_blocks = pending_blocks;
      return this;
    }
    finalize() {
      if (this.finished) {
        return;
      }
      this.finished = true;
      const pending_blocks = this.pending_blocks;
      const h = this.h;
      const k = this.S.k;
      const W = this.W;
      const l = this.pending_blocks_length * 8;
      const L = [
        l / 4294967296 | 0,
        l & 4294967295
      ];
      pending_blocks.push(-2147483648);
      const T = Math.ceil((this.pending_blocks_length + 9) / 64) * 16;
      const padding = new Array(T - pending_blocks.length).fill(0);
      Array.prototype.push.apply(pending_blocks, padding);
      pending_blocks[T - 2] = L[0];
      pending_blocks[T - 1] = L[1];
      for (let i = 0; i < T; i += 16) {
        const M = pending_blocks.slice(i, i + 16);
        let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
        for (let j = 0; j < 80; j++) {
          if (j < 16) {
            W[j] = M[j];
          } else {
            W[j] = (W[j - 3] ^ W[j - 8] ^ W[j - 14] ^ W[j - 16]) << 1 | (W[j - 3] ^ W[j - 8] ^ W[j - 14] ^ W[j - 16]) >>> 31;
          }
          const t = (a << 5 | a >>> 27) + e + W[j] + k[j / 20 | 0];
          if (j < 20) {
            t += (b & c | ~b & d) & 4294967295;
          } else if (j < 40) {
            t += (b ^ c ^ d) & 4294967295;
          } else if (j < 60) {
            t += (b & c | b & d | c & d) & 4294967295;
          } else {
            t += (b ^ c ^ d) & 4294967295;
          }
          e = d;
          d = c;
          c = (b << 30 | b >>> 2) & 4294967295;
          b = a;
          a = t & 4294967295;
        }
        h[0] = h[0] + a & 4294967295;
        h[1] = h[1] + b & 4294967295;
        h[2] = h[2] + c & 4294967295;
        h[3] = h[3] + d & 4294967295;
        h[4] = h[4] + e & 4294967295;
      }
    }
    get digest() {
      this.finalize();
      const h = this.h;
      return [
        h[0] >> 24 & 255,
        h[0] >> 16 & 255,
        h[0] >> 8 & 255,
        h[0] & 255,
        h[1] >> 24 & 255,
        h[1] >> 16 & 255,
        h[1] >> 8 & 255,
        h[1] & 255,
        h[2] >> 24 & 255,
        h[2] >> 16 & 255,
        h[2] >> 8 & 255,
        h[2] & 255,
        h[3] >> 24 & 255,
        h[3] >> 16 & 255,
        h[3] >> 8 & 255,
        h[3] & 255,
        h[4] >> 24 & 255,
        h[4] >> 16 & 255,
        h[4] >> 8 & 255,
        h[4] & 255
      ];
    }
    get hex_digest() {
      const d = this.digest;
      let hex = "";
      for (let i = 0; i < d.length; i++) {
        hex += (d[i] < 16 ? "0" : "") + d[i].toString(16);
      }
      return hex;
    }
  };
  var MD5 = class {
    static hash(data) {
      const sh = new MD5();
      sh.update(data);
      return sh.hex_digest;
    }
    constructor() {
      this.h = [1732584193, 4023233417, 2562383102, 271733878];
      this.m = [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15
      ];
      this.k = new Array(64);
      for (let i = 0; i < 64; i++) {
        this.k[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296);
      }
      this.pending_blocks = [];
      this.pending_blocks_length = 0;
      this.finished = false;
    }
    update(data) {
      if (this.finished) {
        throw new Error("MD5 hash already called");
      }
      if (typeof data === "string") {
        data = stringToBytes(data);
      }
      const pending_blocks = this.pending_blocks;
      const pending_blocks_length = this.pending_blocks_length;
      let i = 0;
      const length = data.length;
      let new_pending_blocks_length = pending_blocks_length + length;
      const chunk_size = 64 - pending_blocks_length % 64;
      if (new_pending_blocks_length >= 64) {
        if (chunk_size > 0) {
          const chunk = data.subarray(0, chunk_size);
          const M = new Uint8Array(pending_blocks_length % 64 + chunk.length);
          let k = 0;
          for (let j = Math.floor(pending_blocks_length / 4); j < pending_blocks.length; j++) {
            M[k++] = pending_blocks[j] >> 24 & 255;
            M[k++] = pending_blocks[j] >> 16 & 255;
            M[k++] = pending_blocks[j] >> 8 & 255;
            M[k++] = pending_blocks[j] & 255;
          }
          M.set(chunk, pending_blocks_length % 64);
          for (let j = 0; j < M.length; j += 4) {
            pending_blocks.push(M[j] << 24 | M[j + 1] << 16 | M[j + 2] << 8 | M[j + 3]);
          }
          i += chunk_size;
        }
        while (i + 64 <= length) {
          for (let k = 0; k < 16; k++) {
            pending_blocks.push(data[i] << 24 | data[i + 1] << 16 | data[i + 2] << 8 | data[i + 3]);
            i += 4;
          }
        }
      }
      let k = 0;
      const remaining = data.subarray(i);
      const M = new Uint8Array(remaining.length);
      M.set(remaining);
      for (let j = 0; j < M.length; j += 4) {
        pending_blocks.push(M[j] << 24 | M[j + 1] << 16 | M[j + 2] << 8 | M[j + 3]);
      }
      this.pending_blocks_length = new_pending_blocks_length;
      this.pending_blocks = pending_blocks;
      return this;
    }
    finalize() {
      if (this.finished) {
        return;
      }
      this.finished = true;
      const pending_blocks = this.pending_blocks;
      const h = this.h;
      const k = this.k;
      const m = this.m;
      const l = this.pending_blocks_length * 8;
      const L = [
        l & 4294967295,
        l / 4294967296 | 0
      ];
      pending_blocks.push(2147483648);
      const T = Math.ceil((this.pending_blocks_length + 9) / 64) * 16;
      const padding = new Array(T - pending_blocks.length).fill(0);
      Array.prototype.push.apply(pending_blocks, padding);
      pending_blocks[T - 2] = L[0];
      pending_blocks[T - 1] = L[1];
      for (let i = 0; i < T; i += 16) {
        const M = pending_blocks.slice(i, i + 16);
        let a = h[0], b = h[1], c = h[2], d = h[3];
        let f, g;
        for (let j = 0; j < 64; j++) {
          if (j < 16) {
            f = b & c | ~b & d;
            g = j;
          } else if (j < 32) {
            f = d & b | ~d & c;
            g = 1 + 5 * j & 15;
          } else if (j < 48) {
            f = b ^ c ^ d;
            g = 5 + 3 * j & 15;
          } else {
            f = c ^ (b | ~d);
            g = 7 * j & 15;
          }
          const tmp = d;
          d = c;
          c = b;
          b = b + ((a + f + k[j] + M[g]) << m[j] | (a + f + k[j] + M[g]) >>> 32 - m[j]);
          a = tmp;
        }
        h[0] += a;
        h[1] += b;
        h[2] += c;
        h[3] += d;
      }
    }
    get digest() {
      this.finalize();
      const h = this.h;
      return [
        h[0] & 255,
        h[0] >> 8 & 255,
        h[0] >> 16 & 255,
        h[0] >> 24 & 255,
        h[1] & 255,
        h[1] >> 8 & 255,
        h[1] >> 16 & 255,
        h[1] >> 24 & 255,
        h[2] & 255,
        h[2] >> 8 & 255,
        h[2] >> 16 & 255,
        h[2] >> 24 & 255,
        h[3] & 255,
        h[3] >> 8 & 255,
        h[3] >> 16 & 255,
        h[3] >> 24 & 255
      ];
    }
    get hex_digest() {
      const d = this.digest;
      let hex = "";
      for (let i = 0; i < d.length; i++) {
        hex += (d[i] < 16 ? "0" : "") + d[i].toString(16);
      }
      return hex;
    }
  };
  var PasswordResponses2 = PasswordResponses;
  var PDFDocument = class {
    constructor(pdfManager, arg) {
      this.pdfManager = pdfManager;
      if (isString(arg)) {
        this.url = arg;
      } else if (isObject(arg)) {
        if (arg.url) {
          this.url = arg.url;
        }
        if (arg.data) {
          this.data = arg.data;
        }
        if (arg.password) {
          this.password = arg.password;
        }
        if (arg.initialData) {
          this.initialData = arg.initialData;
        }
      } else {
        throw new Error("PDFDocument: Unknown argument type");
      }
    }
    get numPages() {
      return shadow(this, "numPages", this.pdfManager.ensure("numPages", [this]));
    }
    get fingerprints() {
      return shadow(this, "fingerprints", this.pdfManager.ensure("fingerprints", [this]));
    }
    get pageLabels() {
      return shadow(this, "pageLabels", this.pdfManager.ensure("pageLabels", [this]));
    }
    getPage(pageNumber) {
      return this.pdfManager.ensure("getPage", [
        this,
        pageNumber
      ]);
    }
    cleanup() {
      return this.pdfManager.ensure("cleanup", [this]);
    }
    destroy() {
      this.pdfManager.destroy(this);
    }
  };
  var PDFManager = class {
    constructor(pdfManager, owner, docBaseUrl, enableXfa) {
      this.pdfManager = pdfManager;
      this.owner = owner;
      this.docBaseUrl = docBaseUrl;
      this.enableXfa = enableXfa;
    }
    ensure(obj, name, args) {
      return this.pdfManager.ensure(obj, name, args);
    }
    get docId() {
      return this.pdfManager.docId;
    }
    destroy(doc) {
      this.pdfManager.destroyDoc(doc);
    }
  };
  var LocalPdfManager = class {
    constructor(pdfBug, src) {
      this.pdfBug = pdfBug;
      this.src = src;
      this.docId = `d${LocalPdfManager.nextDocId++}`;
      this.pdfDocs = {};
      this.task = new WorkerTask(`local:${this.docId}`);
      if (this.pdfBug) {
        this.evaluator = new PDFBug(this.pdfDocs, this.docId);
        PDFBug.on = this.evaluator.on.bind(this.evaluator);
        PDFBug.off = this.evaluator.off.bind(this.evaluator);
      }
    }
    ensure(obj, name, args) {
      const docId = this.docId;
      const capability = new PromiseCapability();
      const evaluator = this.evaluator;
      const pdfDocs = this.pdfDocs;
      const src = this.src;
      this.task.callback = function(taskCapability) {
        const doc = pdfDocs[docId] || new PDFDocument(null, src);
        pdfDocs[docId] = doc;
        const worker = new Worker(src, "main");
        const messageHandler = new MessageHandler("main", docId, worker);
        messageHandler.send("doc", "init", {
          doc,
          pdfBug: !!evaluator,
          isOffscreen: false
        });
        const terminating = {
          value: false
        };
        const terminate = function() {
          if (terminating.value) {
            return;
          }
          terminating.value = true;
          if (evaluator) {
            evaluator.cleanup();
          }
          messageHandler.send("doc", "terminate", null);
          worker.terminate();
        };
        doc.destroy = function() {
          terminate();
        };
        const docPromise = messageHandler.sendWithPromise("doc", name, args).then(function(data) {
          capability.resolve(data);
          return data;
        }, function(reason) {
          capability.reject(reason);
        });
        taskCapability.promise.then(function() {
          terminate();
        }, function(reason) {
          capability.reject(reason);
        });
      };
      return capability.promise;
    }
    destroyDoc(doc) {
      doc.destroy();
    }
    terminate() {
      this.task.terminate();
    }
  };
  LocalPdfManager.nextDocId = 0;
  var FakePdfManager = class {
    constructor() {
      this.docId = `d${FakePdfManager.nextDocId++}`;
      this.pdfDocs = {};
      this.evaluator = null;
      this.task = new WorkerTask(`fake:${this.docId}`);
    }
    ensure(obj, name, args) {
      const docId = this.docId;
      const capability = new PromiseCapability();
      const pdfDocs = this.pdfDocs;
      const src = null;
      this.task.callback = function(taskCapability) {
        const doc = pdfDocs[docId] || new PDFDocument(null, src);
        pdfDocs[docId] = doc;
        const terminating = {
          value: false
        };
        const terminate = function() {
          if (terminating.value) {
            return;
          }
          terminating.value = true;
          doc.cleanup();
        };
        doc.destroy = function() {
          terminate();
        };
        const docPromise = doc[name].apply(doc, args).then(function(data) {
          capability.resolve(data);
          return data;
        }, function(reason) {
          capability.reject(reason);
        });
        taskCapability.promise.then(function() {
          terminate();
        }, function(reason) {
          capability.reject(reason);
        });
      };
      return capability.promise;
    }
    destroyDoc(doc) {
      doc.destroy();
    }
    terminate() {
      this.task.terminate();
    }
  };
  FakePdfManager.nextDocId = 0;
  var PDFBug = class {
    constructor(pdfDocs, docId) {
      this.pdfDocs = pdfDocs;
      this.docId = docId;
      this.listeners = {};
    }
    on(name, listener) {
      let listeners = this.listeners[name];
      if (!listeners) {
        listeners = this.listeners[name] = [];
      }
      listeners.push(listener);
    }
    off(name, listener) {
      const listeners = this.listeners[name];
      if (!listeners) {
        return;
      }
      const i = listeners.indexOf(listener);
      if (i >= 0) {
        listeners.splice(i, 1);
      }
    }
    cleanup() {
      this.listeners = {};
    }
    _getDoc() {
      return this.pdfDocs[this.docId];
    }
  };
  var Stream = class {
    constructor(length, source) {
      this.bytes = new Uint8Array(length);
      this.byteLength = length;
      this.source = source;
      this._requests = [];
      this._waitingResolve = null;
      this._progressiveData = false;
      this._aborted = false;
    }
    get isDataLoaded() {
      return this.progressiveData;
    }
    get progressiveData() {
      return this._progressiveData;
    }
    read(begin, end) {
      const bytes = this.bytes;
      if (this.progressiveData) {
        return bytes.subarray(begin, end);
      }
      const capability = new PromiseCapability();
      this._requests.push({
        begin,
        end,
        capability
      });
      return capability.promise;
    }
    async getBytes() {
      if (this.progressiveData) {
        return this.bytes;
      }
      if (this._waitingResolve) {
        await this._waitingResolve.promise;
      }
      return this.bytes;
    }
    cancel(reason) {
      this._aborted = true;
      if (this._waitingResolve) {
        this._waitingResolve.reject(new AbortException(reason));
        this._waitingResolve = null;
      }
      const requests = this._requests;
      this._requests = [];
      for (const request of requests) {
        request.capability.reject(new AbortException(reason));
      }
    }
    push(data) {
      const bytes = this.bytes;
      const offset = this.progressiveData ? this.bytes.length : 0;
      if (offset + data.length > bytes.length) {
        const newBytes = new Uint8Array(offset + data.length);
        newBytes.set(bytes, 0);
        this.bytes = newBytes;
      }
      this.bytes.set(data, offset);
      this._progressiveData = true;
      const requests = this._requests;
      this._requests = [];
      for (const request of requests) {
        const begin = request.begin;
        const end = Math.min(request.end, this.bytes.length);
        request.capability.resolve(this.bytes.subarray(begin, end));
      }
      if (this._waitingResolve) {
        this._waitingResolve.resolve();
        this._waitingResolve = null;
      }
    }
    close() {
      this.progressiveData = true;
      this.cancel("closed");
    }
  };
  var WorkerMessageHandler2 = WorkerMessageHandler;
  var FontRegistry = class {
    constructor() {
      this._fontMap = /* @__PURE__ */ new Map();
      this.loadedFonts = 0;
    }
    registerFont(name, font) {
      this._fontMap.set(name, font);
      this.loadedFonts++;
    }
    get(name) {
      return this._fontMap.get(name);
    }
  };

  // src/core/pattern.js
  var Pattern = class {
    constructor(shading, matrix) {
      this.shading = shading;
      this.matrix = matrix;
    }
  };
  var TilingPattern = class {
    constructor(operatorList, bBox, xstep, ystep, paintType, tilingType, matrix) {
      this.operatorList = operatorList;
      this.bBox = bBox;
      this.xstep = xstep;
      this.ystep = ystep;
      this.paintType = paintType;
      this.tilingType = tilingType;
      this.matrix = matrix;
    }
    getPattern(ctx) {
      const temporaryCanvas = new OffscreenCanvas(this.xstep, this.ystep);
      const temporaryCtx = temporaryCanvas.getContext("2d");
      const gfx = new CanvasGraphics(
        temporaryCtx,
        new CommonObjs(),
        null
        /* fontCache */
      );
      gfx.beginDrawing({
        transform: [1, 0, 0, -1, 0, this.ystep],
        viewport: this.bBox,
        background: "rgba(255, 255, 255, 0)"
      });
      gfx.executeOperatorList(this.operatorList);
      gfx.endDrawing();
      return ctx.createPattern(temporaryCanvas, "repeat");
    }
  };

  // src/core/primitives.js
  var Ref = class _Ref {
    constructor(num, gen) {
      this.num = num;
      this.gen = gen;
    }
    static get(num, gen) {
      const ref = new _Ref(num, gen);
      if (ref.gen === 0 && ref.num <= FREE_REFS_LIMIT) {
        return FREE_REFS[ref.num - 1] || (FREE_REFS[ref.num - 1] = ref);
      }
      return ref;
    }
    toString() {
      return `${this.num}R${this.gen}`;
    }
  };
  var FREE_REFS_LIMIT = 200;
  var FREE_REFS = new Array(FREE_REFS_LIMIT);
  var Name = class _Name {
    constructor(name) {
      this.name = name;
    }
    static get(name) {
      const nameValue = nameObjCache[name];
      if (nameValue) {
        return nameValue;
      }
      const nameObj = new _Name(name);
      nameObjCache[name] = nameObj;
      return nameObj;
    }
    static _clearCache() {
      nameObjCache = /* @__PURE__ */ Object.create(null);
    }
  };
  var nameObjCache = /* @__PURE__ */ Object.create(null);
  var Cmd = class _Cmd {
    constructor(cmd) {
      this.cmd = cmd;
    }
    static get(cmd) {
      const cmdValue = cmdObjCache[cmd];
      if (cmdValue) {
        return cmdValue;
      }
      const cmdObj = new _Cmd(cmd);
      cmdObjCache[cmd] = cmdObj;
      return cmdObj;
    }
    static _clearCache() {
      cmdObjCache = /* @__PURE__ */ Object.create(null);
    }
  };
  var cmdObjCache = /* @__PURE__ */ Object.create(null);
  var Dict = class _Dict {
    constructor(xref = null) {
      this._map = /* @__PURE__ */ Object.create(null);
      this.xref = xref;
      this.objId = null;
      this.suppressEncryption = false;
      this.font = null;
    }
    get(key) {
      return this._map[key];
    }
    getAsync(key) {
      const value = this._map[key];
      if (isRef(value)) {
        return this.xref.fetchAsync(value);
      }
      return Promise.resolve(value);
    }
    getArray(key) {
      const value = this._map[key];
      if (isRef(value)) {
        return this.xref.fetch(value);
      }
      return value;
    }
    getAll() {
      return this._map;
    }
    set(key, value) {
      assert(
        isString(key),
        `Dict.set: The key must be a string, but is ${typeof key}.`
      );
      this._map[key] = value;
    }
    has(key) {
      return key in this._map;
    }
    forEach(callback) {
      for (const key in this._map) {
        callback(key, this.get(key));
      }
    }
    get size() {
      return Object.keys(this._map).length;
    }
    get rawValues() {
      return Object.values(this._map);
    }
    getRaw(key) {
      return this._map[key];
    }
    getKeys() {
      return Object.keys(this._map);
    }
    clear() {
      this._map = /* @__PURE__ */ Object.create(null);
    }
    static get empty() {
      const emptyDict = new _Dict();
      return shadow(this, "empty", emptyDict, true);
    }
    static merge({ xref, dict1, dict2 }) {
      const result = dict1.clone();
      for (const key of dict2.getKeys()) {
        if (!result.has(key)) {
          result.set(key, dict2.getRaw(key));
        }
      }
      return result;
    }
    clone() {
      const dict = new _Dict(this.xref);
      for (const key in this._map) {
        dict._map[key] = this._map[key];
      }
      return dict;
    }
  };
  var RefSet = class {
    constructor(parent = null) {
      this._set = /* @__PURE__ */ new Set(parent?._set);
    }
    has(ref) {
      return this._set.has(ref.toString());
    }
    put(ref) {
      this._set.add(ref.toString());
    }
    putArr(refs) {
      for (const ref of refs) {
        this._set.add(ref.toString());
      }
    }
    remove(ref) {
      this._set.delete(ref.toString());
    }
    clear() {
      this._set.clear();
    }
    [Symbol.iterator]() {
      return this._set.values();
    }
    get size() {
      return this._set.size;
    }
  };
  var RefSetCache = class {
    constructor() {
      this._map = /* @__PURE__ */ new Map();
    }
    get(ref) {
      return this._map.get(ref.toString());
    }
    has(ref) {
      return this._map.has(ref.toString());
    }
    put(ref, set) {
      this._map.set(ref.toString(), set);
    }
    clear() {
      this._map.clear();
    }
  };
  function isRef(obj) {
    return obj instanceof Ref;
  }
  function isName(obj, name = null) {
    if (!(obj instanceof Name)) {
      return false;
    }
    if (name === null) {
      return true;
    }
    return obj.name === name;
  }
  function isCmd(obj, cmd = null) {
    if (!(obj instanceof Cmd)) {
      return false;
    }
    if (cmd === null) {
      return true;
    }
    return obj.cmd === cmd;
  }
  function isDict(obj, type = null) {
    if (!(obj instanceof Dict)) {
      return false;
    }
    if (type === null) {
      return true;
    }
    const dictType = obj.get("Type");
    return isName(dictType) && dictType.name === type;
  }
  function isStream(obj) {
    return typeof obj === "object" && obj !== null && obj.getBytes !== undefined;
  }
  function isArray(obj) {
    return Array.isArray(obj);
  }
  var EOF = {};

  // src/core/colorspace.js
  var ColorSpace = class {
    constructor(name, numComps) {
      this.name = name;
      this.numComps = numComps;
    }
    getOutputLength(inputLength) {
      let cups = this.numComps;
      let r = 0;
      while (cups > 0) {
        r++;
        cups -= 4;
      }
      return r * inputLength;
    }
    static get(name, xref, resources) {
      switch (name) {
        case "DeviceGray":
        case "G":
          return this.DeviceGray;
        case "DeviceRGB":
        case "RGB":
          return this.DeviceRGB;
        case "DeviceCMYK":
        case "CMYK":
          return this.DeviceCMYK;
        case "Pattern":
          return new PatternCS(null);
      }
      if (isName(name)) {
        const cs = resources.get("ColorSpace");
        if (cs) {
          const csName = cs.get(name.name);
          if (csName) {
            return this.parse(csName, xref, resources);
          }
        }
      }
      return this.parse(name, xref, resources);
    }
    static parse(cs, xref, resources) {
      if (isArray(cs)) {
        const type = isName(cs[0]) ? cs[0].name : null;
        switch (type) {
          case "DeviceGray":
          case "G":
          case "DeviceRGB":
          case "RGB":
          case "DeviceCMYK":
          case "CMYK":
          case "Pattern":
            return this.get(type);
          case "CalGray":
            return new CalGrayCS(cs[1]);
          case "CalRGB":
            return new CalRGBCS(cs[1]);
          case "ICCBased":
            return new ICCBasedCS(cs[1].getDict().N, xref.fetchIfRef(cs[1]));
          case "Indexed":
            return new IndexedCS(this.parse(cs[1], xref, resources), cs[2], cs[3]);
          case "Separation":
            return new SeparationCS(
              cs[1],
              this.parse(cs[2], xref, resources),
              cs[3]
            );
          case "DeviceN":
            return new DeviceNCS(cs[1], this.parse(cs[2], xref, resources), cs[3]);
          default:
            throw new Error(`unsupported colorspace ${type}`);
        }
      } else if (isName(cs)) {
        return this.get(cs.name, xref, resources);
      } else {
        throw new Error(`unsupported colorspace ${cs}`);
      }
    }
    static _cache(cacheKey, xref, resources, cs) {
      if (!resources) {
        throw new Error("Missing resources for caching colorspace.");
      }
      const csCache = resources.get("ColorSpaceCache");
      if (csCache.has(cacheKey)) {
        return csCache.get(cacheKey);
      }
      let newCS;
      try {
        newCS = this.parse(cs, xref, resources);
        csCache.set(cacheKey, newCS);
      } catch (ex) {
        csCache.set(cacheKey, this.DeviceGray);
        warn(
          `Unable to parse colorspace "${cacheKey}", falling back to "DeviceGray": ${ex}.`
        );
        newCS = this.DeviceGray;
      }
      return newCS;
    }
    static get singletons() {
      const singletons = {
        DeviceGray: null,
        DeviceRGB: null,
        DeviceCMYK: null
      };
      return shadow(this, "singletons", singletons);
    }
    static get DeviceGray() {
      return shadow(this, "DeviceGray", new DeviceGrayCS());
    }
    static get DeviceRGB() {
      return shadow(this, "DeviceRGB", new DeviceRGBCS());
    }
    static get DeviceCMYK() {
      return shadow(this, "DeviceCMYK", new DeviceCMYKCS());
    }
  };
  var GrayCS = class extends ColorSpace {
    constructor(name, numComps) {
      super(name, numComps);
    }
    getRgb(src, srcOffset, dest, destOffset) {
      const gray = src[srcOffset];
      dest[destOffset] = gray;
      dest[destOffset + 1] = gray;
      dest[destOffset + 2] = gray;
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      const gray = src[srcOffset];
      dest[destOffset] = gray;
      dest[destOffset + 1] = gray;
      dest[destOffset + 2] = gray;
    }
    getOutputLength(inputLength) {
      return inputLength * 3;
    }
  };
  var RgbCS = class extends ColorSpace {
    constructor(name, numComps) {
      super(name, numComps);
    }
    getRgb(src, srcOffset, dest, destOffset) {
      dest[destOffset] = src[srcOffset];
      dest[destOffset + 1] = src[srcOffset + 1];
      dest[destOffset + 2] = src[srcOffset + 2];
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      dest[destOffset] = src[srcOffset];
      dest[destOffset + 1] = src[srcOffset + 1];
      dest[destOffset + 2] = src[srcOffset + 2];
    }
    getOutputLength(inputLength) {
      return inputLength;
    }
  };
  var DeviceGrayCS = class extends GrayCS {
    constructor() {
      super("DeviceGray", 1);
    }
    get basespace() {
      return shadow(this, "basespace", this);
    }
    get usesZeroToOneRange() {
      return shadow(this, "usesZeroToOneRange", true);
    }
  };
  var CalGrayCS = class extends GrayCS {
    constructor(params) {
      super("CalGray", 1);
      this.whitePoint = params.get("WhitePoint");
      this.blackPoint = params.get("BlackPoint");
      this.gamma = params.get("Gamma");
    }
    getRgb(src, srcOffset, dest, destOffset) {
      let gray = src[srcOffset];
      if (this.gamma !== 1) {
        gray = gray ** this.gamma;
      }
      dest[destOffset] = gray;
      dest[destOffset + 1] = gray;
      dest[destOffset + 2] = gray;
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      this.getRgb(src, srcOffset, dest, destOffset);
    }
  };
  var DeviceRGBCS = class extends RgbCS {
    constructor() {
      super("DeviceRGB", 3);
    }
    get basespace() {
      return shadow(this, "basespace", this);
    }
    get usesZeroToOneRange() {
      return shadow(this, "usesZeroToOneRange", true);
    }
  };
  var CalRGBCS = class extends RgbCS {
    constructor(params) {
      super("CalRGB", 3);
      this.whitePoint = params.get("WhitePoint");
      this.blackPoint = params.get("BlackPoint");
      this.gamma = params.get("Gamma");
      this.matrix = params.get("Matrix");
    }
    getRgb(src, srcOffset, dest, destOffset) {
      let r = src[srcOffset], g = src[srcOffset + 1], b = src[srcOffset + 2];
      const gamma = this.gamma;
      if (gamma && (gamma[0] !== 1 || gamma[1] !== 1 || gamma[2] !== 1)) {
        r = r ** gamma[0];
        g = g ** gamma[1];
        b = b ** gamma[2];
      }
      const matrix = this.matrix;
      if (matrix) {
        const r2 = r * matrix[0] + g * matrix[1] + b * matrix[2];
        const g2 = r * matrix[3] + g * matrix[4] + b * matrix[5];
        const b2 = r * matrix[6] + g * matrix[7] + b * matrix[8];
        r = r2;
        g = g2;
        b = b2;
      }
      dest[destOffset] = r;
      dest[destOffset + 1] = g;
      dest[destOffset + 2] = b;
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      this.getRgb(src, srcOffset, dest, destOffset);
    }
  };
  var DeviceCMYKCS = class extends ColorSpace {
    constructor() {
      super("DeviceCMYK", 4);
    }
    getRgb(src, srcOffset, dest, destOffset) {
      const c = src[srcOffset], m = src[srcOffset + 1], y = src[srcOffset + 2], k = src[srcOffset + 3];
      dest[destOffset] = 255 * (1 - c) * (1 - k);
      dest[destOffset + 1] = 255 * (1 - m) * (1 - k);
      dest[destOffset + 2] = 255 * (1 - y) * (1 - k);
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      const c = src[srcOffset], m = src[srcOffset + 1], y = src[srcOffset + 2], k = src[srcOffset + 3];
      dest[destOffset] = 255 * (1 - c) * (1 - k);
      dest[destOffset + 1] = 255 * (1 - m) * (1 - k);
      dest[destOffset + 2] = 255 * (1 - y) * (1 - k);
    }
    getOutputLength(inputLength) {
      return inputLength / 4 * 3;
    }
    get basespace() {
      return shadow(this, "basespace", this);
    }
    get usesZeroToOneRange() {
      return shadow(this, "usesZeroToOneRange", true);
    }
  };
  var ICCBasedCS = class extends ColorSpace {
    constructor(numComps, stream) {
      super("ICCBased", numComps);
      this.stream = stream;
      this.iccProfile = new ICCProfile(stream);
      switch (numComps) {
        case 1:
          this.base = ColorSpace.DeviceGray;
          break;
        case 3:
          this.base = ColorSpace.DeviceRGB;
          break;
        case 4:
          this.base = ColorSpace.DeviceCMYK;
          break;
        default:
          throw new Error("ICCBased color space with " + numComps + " components not supported.");
      }
    }
    getRgb(src, srcOffset, dest, destOffset) {
      this.base.getRgb(src, srcOffset, dest, destOffset);
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      this.base.getRgbItem(src, srcOffset, dest, destOffset);
    }
  };
  var PatternCS = class extends ColorSpace {
    constructor(baseCS) {
      super("Pattern", baseCS ? baseCS.numComps : 1);
      this.base = baseCS;
    }
    getRgb(src, srcOffset, dest, destOffset) {
      this.base.getRgb(src, srcOffset, dest, destOffset);
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      this.base.getRgbItem(src, srcOffset, dest, destOffset);
    }
  };
  var IndexedCS = class extends ColorSpace {
    constructor(base, hival, lookup) {
      super("Indexed", 1);
      this.base = base;
      this.hival = hival;
      if (isStream(lookup)) {
        const bytes = lookup.getBytes();
        const length = base.numComps * (hival + 1);
        this.lookup = bytes.slice(0, length);
      } else {
        this.lookup = lookup;
      }
    }
    getRgb(src, srcOffset, dest, destOffset) {
      const numComps = this.base.numComps;
      const lookup = this.lookup;
      const lookupPos = src[srcOffset] * numComps;
      this.base.getRgbItem(lookup, lookupPos, dest, destOffset);
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      this.getRgb(src, srcOffset, dest, destOffset);
    }
    getOutputLength(inputLength) {
      return inputLength * 3;
    }
  };
  var AlternateCS = class extends ColorSpace {
    constructor(name, numComps, base, tintFn) {
      super(name, numComps);
      this.base = base;
      this.tintFn = tintFn;
      this.tmp = new Float32Array(base.numComps);
    }
    getRgb(src, srcOffset, dest, destOffset) {
      const tmp = this.tmp;
      this.tintFn(src, srcOffset, tmp, 0);
      this.base.getRgbItem(tmp, 0, dest, destOffset);
    }
    getRgbItem(src, srcOffset, dest, destOffset) {
      const tmp = this.tmp;
      this.tintFn(src, srcOffset, tmp, 0);
      this.base.getRgbItem(tmp, 0, dest, destOffset);
    }
    getOutputLength(inputLength) {
      return this.base.getOutputLength(inputLength * this.base.numComps / this.numComps);
    }
  };
  var SeparationCS = class extends AlternateCS {
    constructor(name, base, tintFn) {
      super("Separation", 1, base, tintFn);
      this.name = name;
    }
  };
  var DeviceNCS = class extends AlternateCS {
    constructor(names, base, tintFn) {
      super("DeviceN", names.length, base, tintFn);
      this.names = names;
    }
  };

  // src/core/function.js
  var PostScriptStack = function PostScriptStackClosure() {
    const MAX_STACK_SIZE = 100;
    const PostScriptStack2 = function PostScriptStack2(initialStack) {
      this.stack = initialStack || [];
    };
    PostScriptStack2.prototype = {
      push: function PostScriptStack_push(value) {
        if (this.stack.length >= MAX_STACK_SIZE) {
          throw new Error("PostScript stack limit");
        }
        this.stack.push(value);
      },
      pop: function PostScriptStack_pop() {
        if (this.stack.length <= 0) {
          throw new Error("PostScript stack underflow");
        }
        return this.stack.pop();
      },
      copy: function PostScriptStack_copy(n) {
        if (this.stack.length + n >= MAX_STACK_SIZE) {
          throw new Error("PostScript stack limit");
        }
        const stack = this.stack;
        for (let i = stack.length - n; i < stack.length; i++) {
          stack.push(stack[i]);
        }
      },
      index: function PostScriptStack_index(n) {
        this.push(this.stack[this.stack.length - n - 1]);
      },
      roll: function PostScriptStack_roll(n, p) {
        const stack = this.stack;
        const l = stack.length - n;
        const r = stack.length - 1;
        const c = l + (p > 0 ? p % n : (p % n + n) % n);
        for (let i = l, j = r; i < j; i++, j--) {
          const t = stack[i];
          stack[i] = stack[j];
          stack[j] = t;
        }
        for (let i = l, j = c - 1; i < j; i++, j--) {
          const t = stack[i];
          stack[i] = stack[j];
          stack[j] = t;
        }
        for (let i = c, j = r; i < j; i++, j--) {
          const t = stack[i];
          stack[i] = stack[j];
          stack[j] = t;
        }
      }
    };
    return PostScriptStack2;
  }();
  var PostScriptParser = class {
    constructor(lexer) {
      this.lexer = lexer;
    }
    parse() {
      const lexer = this.lexer;
      const executables = [Promise.resolve()];
      let promise = Promise.resolve();
      while (true) {
        const token = lexer.getToken();
        if (!token) {
          break;
        }
        if (token.type === "executable") {
          executables.push(token.value);
        } else {
          promise = promise.then(function() {
            return Promise.all(executables).then(function(resolved) {
              for (let i = 1; i < resolved.length; i++) {
                if (resolved[i]) {
                  throw new Error(
                    'postscript parser found some pending promises'
                  );
                }
              }
              const result = [token.value];
              executables.length = 1;
              executables[0] = Promise.resolve(result);
              return result;
            });
          });
        }
      }
      return promise.then(function() {
        return Promise.all(executables).then(function(resolved) {
          return resolved.length > 1 ? resolved.slice(1) : [];
        });
      });
    }
  };
  var PostScriptEvaluator = class {
    constructor(operators) {
      this.operators = operators;
    }
    evaluate(program) {
      const stack = new PostScriptStack();
      const operators = this.operators;
      for (const token of program) {
        if (token.charAt(0) === "/") {
          stack.push(token);
        } else if (operators.hasOwnProperty(token)) {
          const op = operators[token];
          if (typeof op === "function") {
            op(stack);
          } else {
            stack.push(op);
          }
        } else {
          let num;
          if (isString(token) && (num = parseFloat(token)) == token) {
            stack.push(num);
          } else {
            stack.push(token);
          }
        }
      }
      return stack.stack;
    }
  };
  var Function = class {
    constructor(xref, isEval) {
      this.xref = xref;
      this.isEval = isEval;
    }
    static get(xref, fn, isEval) {
      if (!fn) {
        return null;
      }
      let fnObj;
      if (isStream(fn)) {
        const dict = fn.dict;
        const type = dict.get("FunctionType");
        switch (type) {
          case 0:
            fnObj = new PostScriptFunction(xref, fn, isEval);
            break;
          case 2:
            fnObj = new ExponentialFunction(xref, fn, isEval);
            break;
          case 3:
            fnObj = new StitchingFunction(xref, fn, isEval);
            break;
          case 4:
            fnObj = new SampledFunction(xref, fn, isEval);
            break;
          default:
            throw new Error(`unknown function type: ${type}`);
        }
      } else if (isArray(fn)) {
        fnObj = new StitchingFunction(xref, fn, isEval);
      } else {
        throw new Error("invalid function");
      }
      return fnObj;
    }
  };
  var PostScriptFunction = class extends Function {
    constructor(xref, fn, isEval) {
      super(xref, isEval);
      const dict = fn.dict;
      this.domain = dict.get("Domain");
      this.range = dict.get("Range");
      this.size = dict.get("Size");
      this.encode = dict.get("Encode");
      this.decode = dict.get("Decode");
      const lexer = new PostScriptLexer(fn);
      const parser = new PostScriptParser(lexer);
      this.program = parser.parse();
    }
    call(args, dest, destOffset) {
      const domain = this.domain, range = this.range, encode = this.encode, decode = this.decode;
      const numOutputs = range.length / 2;
      const numInputs = domain.length / 2;
      const stack = new PostScriptStack();
      for (let i = 0; i < numInputs; i++) {
        let x = args[i];
        const [dmin, dmax] = [domain[2 * i], domain[2 * i + 1]];
        if (x < dmin) {
          x = dmin;
        } else if (x > dmax) {
          x = dmax;
        }
        if (encode) {
          const [emin, emax] = [encode[2 * i], encode[2 * i + 1]];
          x = emin + (x - dmin) * (emax - emin) / (dmax - dmin);
        }
        stack.push(x);
      }
      const evaluator = new PostScriptEvaluator(this.program);
      const result = evaluator.evaluate(this.isEval ? this.isEval(stack) : stack);
      for (let i = 0; i < numOutputs; i++) {
        let y = result[result.length - numOutputs + i];
        const [rmin, rmax] = [range[2 * i], range[2 * i + 1]];
        if (y < rmin) {
          y = rmin;
        } else if (y > rmax) {
          y = rmax;
        }
        if (decode) {
          const [dmin, dmax] = [decode[2 * i], decode[2 * i + 1]];
          y = dmin + (y - rmin) * (dmax - dmin) / (rmax - rmin);
        }
        dest[destOffset + i] = y;
      }
    }
  };
  var ExponentialFunction = class extends Function {
    constructor(xref, fn, isEval) {
      super(xref, isEval);
      const dict = fn.dict;
      this.domain = dict.get("Domain");
      this.range = dict.get("Range");
      this.c0 = dict.get("C0") || [0];
      this.c1 = dict.get("C1") || [1];
      this.n = dict.get("N");
    }
    call(args, dest, destOffset) {
      const domain = this.domain, range = this.range, c0 = this.c0, c1 = this.c1, n = this.n;
      const x = args[0];
      const x_ = Math.min(Math.max(x, domain[0]), domain[1]);
      for (let i = 0, j = range.length / 2; i < j; i++) {
        dest[destOffset + i] = c0[i] + x_ ** n * (c1[i] - c0[i]);
      }
    }
  };
  var StitchingFunction = class extends Function {
    constructor(xref, fn, isEval) {
      super(xref, isEval);
      let dict;
      if (isStream(fn)) {
        dict = fn.dict;
      } else {
        dict = Dict.empty;
      }
      this.domain = dict.get("Domain");
      this.range = dict.get("Range");
      const fns = dict.get("Functions") || fn;
      this.functions = [];
      for (const stream of fns) {
        this.functions.push(Function.get(xref, xref.fetchIfRef(stream), isEval));
      }
      const bounds = dict.get("Bounds");
      this.bounds = [];
      for (let i = 0, ii = fns.length - 1; i < ii; i++) {
        this.bounds.push(bounds[i]);
      }
      const encode = dict.get("Encode");
      this.encode = [];
      for (let i = 0, ii = fns.length; i < ii; i++) {
        const [dmin, dmax] = [this.functions[i].domain[0], this.functions[i].domain[1]];
        const b = i > 0 ? bounds[i - 1] : this.domain[0];
        const b_ = i < bounds.length ? bounds[i] : this.domain[1];
        const [emin, emax] = [encode[2 * i], encode[2 * i + 1]];
        this.encode.push(function(x) {
          return emin + (x - b) * (emax - emin) / (b_ - b);
        });
      }
    }
    call(args, dest, destOffset) {
      const x = args[0];
      const bounds = this.bounds;
      const k = bounds.findIndex((bound) => x < bound);
      const fn = this.functions[k < 0 ? bounds.length : k];
      const x_ = this.encode[k < 0 ? bounds.length : k](x);
      fn.call([x_], dest, destOffset);
    }
  };
  var SampledFunction = class extends Function {
    constructor(xref, fn, isEval) {
      super(xref, isEval);
      const dict = fn.dict;
      this.domain = dict.get("Domain");
      this.range = dict.get("Range");
      this.size = dict.get("Size");
      this.bitsPerSample = dict.get("BitsPerSample");
      this.order = dict.get("Order") || 1;
      this.encode = dict.get("Encode");
      this.decode = dict.get("Decode");
      const stream = fn;
      const numSamples = this.size.reduce((a, b) => a * b, 1);
      const numOutputs = this.range.length / 2;
      const samples = this.samples = new Array(numSamples * numOutputs);
      const reader = new PostScriptLexer(stream);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = reader.read() / (2 ** this.bitsPerSample - 1);
      }
    }
    call(args, dest, destOffset) {
      const domain = this.domain, range = this.range, size = this.size;
      const numInputs = this.domain.length / 2;
      const numOutputs = this.range.length / 2;
      const encode = this.encode;
      const decode = this.decode;
      const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
      const x = new Array(numInputs);
      for (let i = 0; i < numInputs; i++) {
        x[i] = clamp(args[i], domain[2 * i], domain[2 * i + 1]);
        if (encode) {
          const [emin, emax] = [encode[2 * i], encode[2 * i + 1]];
          x[i] = emin + (x[i] - domain[2 * i]) * (emax - emin) / (domain[2 * i + 1] - domain[2 * i]);
        }
        x[i] = (size[i] - 1) * x[i];
      }
      const e = new Array(2 ** numInputs);
      const n = new Array(numInputs);
      let i = 1;
      for (let j = 0; j < numInputs; j++) {
        n[j] = Math.floor(x[j]);
        e[j] = x[j] - n[j];
        i *= size[j];
      }
      const buffer = new Array(numOutputs);
      for (let j = 0; j < numOutputs; j++) {
        buffer[j] = 0;
      }
      for (let j = 0; j < 1 << numInputs; j++) {
        let s = 1;
        let i = 0;
        for (let k = 0; k < numInputs; k++) {
          s *= j >> k & 1 ? e[k] : 1 - e[k];
          i += (clamp(n[k] + (j >> k & 1), 0, size[k] - 1) - 1) * size.slice(0, k).reduce((a, b) => a * b, 1);
        }
        for (let k = 0; k < numOutputs; k++) {
          buffer[k] += this.samples[i * numOutputs + k] * s;
        }
      }
      for (let i = 0; i < numOutputs; i++) {
        let y = buffer[i];
        if (decode) {
          const [dmin, dmax] = [decode[2 * i], decode[2 * i + 1]];
          y = dmin + y * (dmax - dmin);
        }
        dest[destOffset + i] = clamp(y, range[2 * i], range[2 * i + 1]);
      }
    }
  };
  var PostScriptLexer = class {
    constructor(stream) {
      this.stream = stream;
      this.tok = "";
      this.comments = [];
    }
    getToken() {
      let comment = false;
      let ch = this.stream.getChar();
      while (isSpace(ch)) {
        ch = this.stream.getChar();
      }
      if (!ch) {
        return null;
      }
      if (ch === "%") {
        comment = true;
      }
      let tok = "";
      while (ch) {
        if (comment) {
          if (ch === "\r" || ch === "\n") {
            comment = false;
          }
        } else if (isSpace(ch)) {
          break;
        } else if (ch === "(" || ch === ")" || ch === "<" || ch === ">" || ch === "[" || ch === "]" || ch === "{" || ch === "}" || ch === "/" || ch === "%") {
          if (tok.length > 0) {
            this.stream.skip(-1);
          } else {
            tok = ch;
          }
          break;
        } else {
          tok += ch;
        }
        ch = this.stream.getChar();
      }
      if (tok.length === 0) {
        return this.getToken();
      }
      if (tok === "{") {
        tok = this.readBlock();
      } else if (tok === "<<") {
        tok = this.readDict();
      }
      return {
        type: "literal",
        value: tok
      };
    }
    readBlock() {
      let block = [];
      let ch;
      while ((ch = this.stream.getChar()) && ch !== "}") {
        if (isSpace(ch)) {
          continue;
        }
        if (ch === "{") {
          block.push(this.readBlock());
        } else {
          block.push(ch);
        }
      }
      return block;
    }
    readDict() {
      let dict = new Dict();
      let ch;
      while ((ch = this.stream.getChar()) && ch !== ">") {
        if (isSpace(ch)) {
          continue;
        }
        if (ch === "/") {
          let key = "";
          while ((ch = this.stream.getChar()) && !isSpace(ch) && ch !== "/") {
            key += ch;
          }
          this.stream.skip(-1);
          const value = this.getToken().value;
          dict.set(key, value);
        }
      }
      return dict;
    }
  };
  function isSpace(ch) {
    return ch === " " || ch === "	" || ch === "\r" || ch === "\n";
  }

  // src/core/parser.js
  var Parser = class {
    constructor({ lexer, xref, recoveryMode = false }) {
      this.lexer = lexer;
      this.xref = xref;
      this.recoveryMode = recoveryMode;
      this.obj = null;
    }
    getObj() {
      if (this.obj !== null) {
        const obj = this.obj;
        this.obj = null;
        return obj;
      }
      return this.lexer.getObj();
    }
    undo() {
      this.obj = this.lexer.getObj();
    }
  };
  var Lexer = class {
    constructor(stream, knownCommands) {
      this.stream = stream;
      this.knownCommands = knownCommands;
      this.nextChar();
    }
    nextChar() {
      return this.currentChar = this.stream.getChar();
    }
    getObj(knownCommands) {
      knownCommands = knownCommands || this.knownCommands;
      let ch = this.currentChar;
      while (true) {
        if (ch === -1) {
          return EOF;
        }
        if (ch >= 9 && ch <= 13 || ch === 32) {
          ch = this.nextChar();
          continue;
        }
        if (ch === 37) {
          do {
            ch = this.nextChar();
          } while (ch !== -1 && ch !== 10 && ch !== 13);
          continue;
        }
        break;
      }
      switch (ch) {
        case 48:
        case 49:
        case 50:
        case 51:
        case 52:
        case 53:
        case 54:
        case 55:
        case 56:
        case 57:
        case 43:
        case 45:
        case 46:
          return this.getNumber();
        case 40:
          return this.getString();
        case 47:
          return this.getName();
        case 91:
          this.nextChar();
          return this.getArray();
        case 60:
          ch = this.nextChar();
          if (ch === 60) {
            this.nextChar();
            return this.getDict();
          }
          return this.getHexString();
        case 123:
          return this.getObj();
        case 125:
          return this.getObj();
      }
      let command = "";
      do {
        command += String.fromCharCode(ch);
        ch = this.nextChar();
      } while (ch !== -1 && command.length < 128 && !(ch >= 9 && ch <= 13 || ch === 32 || ch === 37 || ch === 40 || ch === 41 || ch === 47 || ch === 91 || ch ===
      93 || ch === 60 || ch === 62 || ch === 123 || ch === 125));
      if (command === "true") {
        return true;
      }
      if (command === "false") {
        return false;
      }
      if (command === "null") {
        return null;
      }
      const cmd = knownCommands?.[command];
      if (cmd) {
        return cmd;
      }
      return Cmd.get(command);
    }
    getNumber() {
      let ch = this.currentChar;
      let str = "";
      let isFloat = false;
      while (ch !== -1) {
        if (ch === 46) {
          isFloat = true;
          str += ".";
        } else if (ch === 45) {
          str += "-";
        } else if (ch === 43) {
        } else if (ch >= 48 && ch <= 57) {
          str += String.fromCharCode(ch);
        } else {
          break;
        }
        ch = this.nextChar();
      }
      if (isFloat) {
        return parseFloat(str);
      } else {
        return parseInt(str, 10);
      }
    }
    getString() {
      let ch = this.nextChar();
      let str = "";
      let nesting = 0;
      while (ch !== -1) {
        if (ch === 40) {
          nesting++;
          str += "(";
        } else if (ch === 41) {
          if (nesting === 0) {
            this.nextChar();
            return str;
          }
          nesting--;
          str += ")";
        } else if (ch === 92) {
          ch = this.nextChar();
          switch (ch) {
            case 110:
              str += "\n";
              break;
            case 114:
              str += "\r";
              break;
            case 116:
              str += "	";
              break;
            case 98:
              str += "\b";
              break;
            case 102:
              str += "\f";
              break;
            case 92:
            case 40:
            case 41:
              str += String.fromCharCode(ch);
              break;
            case 48:
            case 49:
            case 50:
            case 51:
            case 52:
            case 53:
            case 54:
            case 55:
              let octal = ch - 48;
              ch = this.nextChar();
              if (ch >= 48 && ch <= 55) {
                octal = octal * 8 + (ch - 48);
                ch = this.nextChar();
                if (ch >= 48 && ch <= 55) {
                  octal = octal * 8 + (ch - 48);
                } else {
                  this.stream.skip(-1);
                }
              } else {
                this.stream.skip(-1);
              }
              str += String.fromCharCode(octal);
              break;
            case 13:
              ch = this.nextChar();
              if (ch !== 10) {
                this.stream.skip(-1);
              }
              break;
            case 10:
              break;
            default:
              str += String.fromCharCode(ch);
          }
        } else {
          str += String.fromCharCode(ch);
        }
        ch = this.nextChar();
      }
      return str;
    }
    getName() {
      let ch = this.nextChar();
      let str = "";
      while (ch !== -1) {
        const char = String.fromCharCode(ch);
        if (ch >= 9 && ch <= 13 || ch === 32 || ch === 37 || ch === 40 || ch === 41 || ch === 47 || ch === 91 || ch === 93 || ch === 60 || ch === 62 || ch ===
        123 || ch === 125) {
          break;
        }
        if (ch === 35) {
          ch = this.nextChar();
          if (ch === -1) {
            break;
          }
          const hex = [];
          for (let i = 0; i < 2; i++) {
            if (ch >= 48 && ch <= 57 || ch >= 65 && ch <= 70 || ch >= 97 && ch <= 102) {
              hex.push(char);
            } else {
              break;
            }
            ch = this.nextChar();
          }
          if (hex.length < 2) {
            warn("Lexer_getName: Invalid hexadecimal afrer #");
            str += "#" + hex.join("");
            continue;
          }
          str += String.fromCharCode(parseInt(hex.join(""), 16));
        } else {
          str += char;
        }
        ch = this.nextChar();
      }
      if (str.length > 127) {
        warn(`Lexer_getName: name token is longer than 127 bytes: ${str.length}`);
      }
      return Name.get(str);
    }
    getArray() {
      const arr = [];
      while (true) {
        let obj = this.getObj();
        if (obj === EOF) {
          warn("End of file inside array");
          break;
        }
        if (isCmd(obj, "]")) {
          break;
        }
        arr.push(obj);
      }
      return arr;
    }
    getDict() {
      const dict = new Dict();
      while (true) {
        let key = this.getObj();
        if (key === EOF) {
          warn("End of file inside dictionary");
          break;
        }
        if (isCmd(key, ">>")) {
          break;
        }
        if (!isName(key)) {
          warn(`Invalid key in dictionary: ${key}`);
          continue;
        }
        let obj = this.getObj();
        if (obj === EOF) {
          warn("End of file inside dictionary");
          break;
        }
        if (isCmd(obj, ">>")) {
          warn(`Unexpected ">>" in dictionary`);
          break;
        }
        dict.set(key.name, obj);
      }
      return dict;
    }
    getHexString() {
      let str = "";
      let ch = this.currentChar;
      let isFirstHex = true;
      let firstDigit;
      while (ch !== -1) {
        if (ch === 62) {
          this.nextChar();
          break;
        }
        if (ch >= 9 && ch <= 13 || ch === 32) {
          ch = this.nextChar();
          continue;
        }
        let digit;
        if (ch >= 48 && ch <= 57) {
          digit = ch - 48;
        } else if (ch >= 65 && ch <= 70) {
          digit = ch - 65 + 10;
        } else if (ch >= 97 && ch <= 102) {
          digit = ch - 97 + 10;
        } else {
          warn(`Invalid hx character in stream: ${ch}`);
          ch = this.nextChar();
          continue;
        }
        if (isFirstHex) {
          firstDigit = digit;
        } else {
          str += String.fromCharCode(firstDigit << 4 | digit);
        }
        isFirstHex = !isFirstHex;
        ch = this.nextChar();
      }
      if (!isFirstHex) {
        str += String.fromCharCode(firstDigit << 4);
      }
      return str;
    }
  };
  var Linearization = class {
    static create(stream) {
      const parser = new Parser({
        lexer: new Lexer(stream)
      });
      const obj1 = parser.getObj();
      const obj2 = parser.getObj();
      const obj3 = parser.getObj();
      const obj4 = parser.getObj();
      if (!(typeof obj1 === "number" && obj2 === 0 && isCmd(obj3, "obj") && isDict(obj4))) {
        return null;
      }
      const linearization = new Linearization(stream);
      linearization.dictionary = obj4;
      return linearization;
    }
    constructor(stream) {
      this.stream = stream;
    }
    get length() {
      const dictionary = this.dictionary;
      const length = dictionary.get("L");
      return shadow(this, "length", length);
    }
    get hints() {
      const dictionary = this.dictionary;
      const hints = dictionary.get("H");
      return shadow(this, "hints", hints);
    }
    get objectNumber() {
      const dictionary = this.dictionary;
      const objectNumber = dictionary.get("O");
      return shadow(this, "objectNumber", objectNumber);
    }
    get end() {
      const dictionary = this.dictionary;
      const end = dictionary.get("E");
      return shadow(this, "end", end);
    }
    get pageCount() {
      const dictionary = this.dictionary;
      const pageCount = dictionary.get("N");
      return shadow(this, "pageCount", pageCount);
    }
    get mainXRefEntriesOffset() {
      const dictionary = this.dictionary;
      const mainXRefEntriesOffset = dictionary.get("T");
      return shadow(this, "mainXRefEntriesOffset", mainXRefEntriesOffset);
    }
    get pageFirst() {
      const dictionary = this.dictionary;
      const pageFirst = dictionary.get("P");
      return shadow(this, "pageFirst", pageFirst);
    }
  };
  var PDFImage = class {
    static create(xref, res, inline, stream, isMask) {
      const dict = stream.dict;
      const width = dict.get("Width", "W");
      const height = dict.get("Height", "H");
      if (Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0) {
        const image = new PDFImage(xref, res, inline, stream, isMask);
        if (image.valid) {
          return image;
        }
      }
      warn("Invalid image parameters.");
      return new PDFImage(
        xref,
        res,
        inline,
        new Stream(null),
        isMask
        /* dict */
      );
    }
    constructor(xref, res, inline, stream, isMask) {
      this.xref = xref;
      this.res = res;
      this.inline = inline;
      this.stream = stream;
      this.dict = stream.dict;
      this.width = this.dict.get("Width", "W");
      this.height = this.dict.get("Height", "H");
      this.isMask = isMask;
      this.valid = true;
    }
    get transferMap() {
      if (this.isMask) {
        const decode = this.dict.get("Decode", "D");
        if (Array.isArray(decode) && (decode[0] === 1 && decode[1] === 0 || decode.every((x) => x === 0))) {
          return shadow(this, "transferMap", [1, 0]);
        }
      }
      return shadow(this, "transferMap", [0, 1]);
    }
    get bytes() {
      if (!this.stream) {
        return shadow(this, "bytes", null);
      }
      const bytes = this.stream.getBytes();
      const length = bytes.length;
      if (length === 0) {
        return shadow(this, "bytes", null);
      }
      const dict = this.dict;
      const filter = dict.get("Filter", "F");
      const params = dict.get("DecodeParms", "DP");
      if (!filter) {
        return shadow(this, "bytes", bytes);
      }
      const maybeLength = this.stream.getBaseStreams()?.[0]?.length;
      const stream = new Stream(bytes, 0, length, dict, maybeLength);
      return shadow(
        this,
        "bytes",
        stream.readAllBytes()
      );
    }
    get colorSpace() {
      return shadow(
        this,
        "colorSpace",
        ColorSpace.parse(this.dict.get("ColorSpace", "CS"), this.xref, this.res)
      );
    }
    get bitsPerComponent() {
      return this.dict.get("BitsPerComponent", "BPC") || 8;
    }
  };

  // src/core/evaluator.js
  var PartialEvaluator = class {
    constructor({ xref, handler, pageIndex, idFactory, fontCache, builtInCMapCache, standardFontDataCache, textLayerMode = 0 }) {
      this.xref = xref;
      this.handler = handler;
      this.pageIndex = pageIndex;
      this.idFactory = idFactory;
      this.fontCache = fontCache;
      this.builtInCMapCache = builtInCMapCache;
      this.standardFontDataCache = standardFontDataCache;
      this.textLayerMode = textLayerMode;
    }
    clone(newPageIndex = this.pageIndex) {
      const newEvaluator = Object.create(this);
      newEvaluator.pageIndex = newPageIndex;
      newEvaluator.idFactory = this.idFactory.create();
      return newEvaluator;
    }
    hasBlendModes(resources, nonBlendModes) {
      if (!(resources instanceof Dict)) {
        return false;
      }
      if (resources.has("ExtGState")) {
        const extGState = resources.get("ExtGState");
        for (const key in extGState) {
          const gState = extGState[key];
          const bm = gState.BM;
          if (bm && !nonBlendModes.has(bm)) {
            return true;
          }
        }
      }
      if (resources.has("XObject")) {
        const xObjects = resources.get("XObject");
        for (const key in xObjects) {
          const xObject = xObjects[key];
          if (!isStream(xObject)) {
            continue;
          }
          const xObjectDict = xObject.dict;
          if (!xObjectDict.has("Resources")) {
            continue;
          }
          const xObjectResources = xObjectDict.get("Resources");
          if (this.hasBlendModes(xObjectResources, nonBlendModes)) {
            return true;
          }
        }
      }
      return false;
    }
    getOperatorList({ stream, task, resources, operatorListInfo, initialBidiTexts }) {
      const self = this;
      const xref = this.xref;
      const handler = this.handler;
      const imageCache = {};
      const stats = {
        fnId: null,
        fontId: null,
        xformId: null,
        image: {
          count: 0,
          unique: 0
        },
        inlineImage: {
          count: 0
        },
        shading: {
          count: 0,
          unique: 0
        },
        document: {
          colors: 0,
          fonts: 0,
          forms: 0,
          images: 0,
          shadings: 0
        }
      };
      if (this.pdfBug) {
        this.pdfBug.init({
          stream,
          task,
          resources,
          operatorList: operatorListInfo
        });
      }
      const streamOperations = [];
      let i = 0, ii;
      while ((i = stream.indexOf("BI", i)) !== -1) {
        i += 2;
        let obj = {};
        while ((i = stream.indexOf("ID", i)) !== -1) {
          i += 2;
          const key = stream.getChar();
          stream.skip();
          const value = stream.getChar();
          switch (key) {
            case 66:
              obj.bpc = value;
              break;
            case 67:
              obj.cs = Name.get(String.fromCharCode(value));
              break;
            case 68:
              obj.decode = [value, stream.getChar()];
              break;
            case 72:
              obj.height = value;
              break;
            case 73:
              obj.interpolate = !!value;
              break;
            case 87:
              obj.width = value;
              break;
          }
        }
        if (!obj.cs) {
          const numComps = obj.bpc === 1 ? 1 : 3;
          switch (numComps) {
            case 1:
              obj.cs = Name.get("DeviceGray");
              break;
            case 3:
              obj.cs = Name.get("DeviceRGB");
              break;
            case 4:
              obj.cs = Name.get("DeviceCMYK");
              break;
          }
        }
        const imgData = stream.read(obj.width * obj.height * (obj.bpc / 8));
        streamOperations.push({
          fn: OPS.paintImageXObject,
          args: [
            "inline",
            obj,
            imgData
          ]
        });
      }
      stream.reset();
      const bidiTexts = initialBidiTexts || [];
      const lexer = new Lexer(stream);
      const parser = new Parser({
        lexer,
        xref,
        recoveryMode: true
      });
      const invocations = [];
      let args = [];
      while (true) {
        const obj = parser.getObj();
        if (isCmd(obj)) {
          const cmd = obj.cmd;
          if (cmd === "BI") {
            const imgData = streamOperations.shift();
            this.executeOperator(imgData.fn, imgData.args, {
              handler,
              stats
            });
          } else {
            this.executeOperator(OPS[cmd], args, {
              handler,
              stats
            });
          }
          args = [];
        } else if (obj === EOF) {
          break;
        } else {
          args.push(obj);
        }
      }
      operatorListInfo.fnArray = this.fnArray;
      operatorListInfo.bidiTexts = bidiTexts;
      return Promise.resolve();
    }
    executeOperator(fn, args, state) {
      const handler = state.handler;
      const stats = state.stats;
      switch (fn) {
        case OPS.beginText:
          this.textMatrix = [1, 0, 0, 1, 0, 0];
          this.textLineMatrix = [1, 0, 0, 1, 0, 0];
          handler.send("beginText", []);
          break;
        case OPS.endText:
          handler.send("endText", []);
          break;
        case OPS.setFont:
          const fontName = args[0].name;
          const font = this.fontCache.get(fontName);
          if (!font) {
            const fontRes = this.res.get("Font");
            if (fontRes) {
              const fontDict = fontRes.get(fontName);
              if (fontDict) {
                const newFont = this.fontCache.get(fontDict.objId);
                if (newFont) {
                  this.font = newFont;
                } else {
                  this.font = new Font(this.xref, fontDict, this.fontCache);
                  this.fontCache.set(fontDict.objId, this.font);
                }
              }
            }
          }
          this.fontSize = args[1];
          handler.send("setFont", [
            fontName,
            this.fontSize
          ]);
          break;
        case OPS.showText:
          const str = args[0];
          const textAdvance = this.font.charsToGlyphs(str).reduce((a, g) => a + g.width, 0) * this.fontSize / 1e3;
          this.textMatrix[4] += textAdvance;
          handler.send("showText", [str]);
          break;
        case OPS.paintImageXObject:
          const imgId = args[0];
          const img = this.imageCache[imgId];
          if (img) {
            handler.send("paintImageXObject", [
              img.data,
              img.width,
              img.height
            ]);
            break;
          }
          const xobj = this.res.get("XObject");
          const stream = xobj.get(imgId);
          if (isStream(stream)) {
            const newImg = new PDFImage(this.xref, this.res, false, stream, false);
            this.imageCache[imgId] = newImg;
            if (!newImg.valid) {
              warn("Invalid image");
              break;
            }
            handler.send("paintImageXObject", [
              newImg.data,
              newImg.width,
              newImg.height
            ]);
          } else {
            warn("Invalid xobject");
          }
          break;
        case OPS.shadingFill:
          const shadingName = args[0].name;
          const shadingRes = this.res.get("Shading");
          const shading = shadingRes.get(shadingName);
          if (!shading) {
            warn("Invalid shading");
            break;
          }
          const shadingFill = this.fnArray.get(shading.objId);
          if (shadingFill) {
            handler.send("shadingFill", [shadingFill]);
            break;
          }
          const cs = ColorSpace.get(shading.get("ColorSpace"), this.xref, this.res);
          const fn = Function.get(this.xref, shading.get("Function"));
          const type = shading.get("ShadingType");
          let newShadingFill;
          switch (type) {
            case 2:
              const coords = shading.get("Coords");
              const domain = shading.get("Domain") || [0, 1];
              newShadingFill = {
                type: "axial",
                coords,
                domain,
                cs,
                fn
              };
              break;
            case 3:
              const coords2 = shading.get("Coords");
              const domain2 = shading.get("Domain") || [0, 1];
              newShadingFill = {
                type: "radial",
                coords: coords2,
                domain: domain2,
                cs,
                fn
              };
              break;
            default:
              warn("Invalid shading type");
              break;
          }
          this.fnArray.set(shading.objId, newShadingFill);
          handler.send("shadingFill", [newShadingFill]);
          break;
        default:
          break;
      }
    }
  };

  // src/core/image_stream.js
  var MIN_PDF_MAJOR_VERSION = 1;
  var MIN_PDF_MINOR_VERSION = 0;
  var MAX_PDF_MAJOR_VERSION = 2;
  var MAX_PDF_MINOR_VERSION = 0;
  var ImageStream = class {
    constructor(xref, res, image, decodeInlineImage) {
      this.xref = xref;
      this.res = res;
      this.image = image;
      this.decodeInlineImage = decodeInlineImage;
      this.dict = image.dict;
    }
    getThumbnail() {
      const thumb = this.dict.get("Thumb");
      if (!isStream(thumb)) {
        return null;
      }
      const thumbImage = new PDFImage(this.xref, this.res, false, thumb, false);
      if (!thumbImage.valid) {
        return null;
      }
      return thumbImage;
    }
    get numComps() {
      return this.colorSpace.numComps;
    }
    get colorSpace() {
      const cs = this.dict.get("ColorSpace");
      return ColorSpace.get(cs, this.xref, this.res);
    }
    get bitsPerComponent() {
      return this.dict.get("BitsPerComponent") || 8;
    }
    get intent() {
      return this.dict.get("Intent");
    }
    get smask() {
      const smask = this.dict.get("SMask");
      if (!isStream(smask)) {
        return null;
      }
      const smaskImage = new PDFImage(this.xref, this.res, false, smask, true);
      if (!smaskImage.valid) {
        return null;
      }
      return new ImageStream(this.xref, this.res, smaskImage, false);
    }
    get mask() {
      const mask = this.dict.get("Mask");
      if (!mask) {
        return null;
      }
      if (isStream(mask)) {
        const maskImage = new PDFImage(this.xref, this.res, false, mask, true);
        if (!maskImage.valid) {
          return null;
        }
        return new ImageStream(this.xref, this.res, maskImage, false);
      }
      if (isArray(mask)) {
        const numComps = this.numComps;
        const result = new Array(numComps * 2);
        for (let i = 0; i < numComps; i++) {
          result[2 * i] = mask[2 * i];
          result[2 * i + 1] = mask[2 * i + 1];
        }
        return result;
      }
      warn("Unsupported mask format.");
      return null;
    }
    get data() {
      let data = this.image.bytes;
      if (!data) {
        return null;
      }
      const width = this.image.width;
      const height = this.image.height;
      const bpc = this.bitsPerComponent;
      const rowBytes = width * this.numComps * bpc / 8;
      const imgData = new Uint8Array(width * height * this.numComps);
      const stride = this.decodeInlineImage ? 1 : rowBytes;
      let i, j, k, n, row;
      for (i = 0; i < height; i++) {
        row = data.subarray(i * stride, (i + 1) * stride);
        for (j = 0, k = 0; j < width; j++) {
          for (n = 0; n < this.numComps; n++) {
            imgData[i * width * this.numComps + k++] = row[j * this.numComps + n];
          }
        }
      }
      return imgData;
    }
  };

  // src/core/flate.js
  var FlateStream = class extends DecodeStream {
    constructor(stream, maybeLength, dict) {
      super(maybeLength);
      this.stream = stream;
      this.dict = dict;
      this.bytes = stream.getBytes(maybeLength);
      this.bytesPos = 0;
    }
    readBlock() {
      const pred = this.dict.get("Predictor") || 0;
      if (pred === 0) {
        return;
      }
      const colors = this.dict.get("Colors") || 1;
      const bpc = this.dict.get("BitsPerComponent") || 8;
      const columns = this.dict.get("Columns") || 1;
      const bytes = this.ensureBuffer(this.bytesPos);
      const bytes_ = this.bytes;
      let i = this.bytesPos, length = bytes_.length;
      while (i < length) {
        const row = bytes_.subarray(i, i + columns * colors * bpc / 8);
        const code = row[0];
        if (code === 2) {
          for (let j = 1; j < row.length; j++) {
            row[j] = row[j] + row[j - colors] & 255;
          }
        } else {
          warn(`Unsupported predictor: ${code}`);
        }
        i += row.length;
      }
    }
  };

  // src/core/decode.js
  var DecodeStream = class extends BaseStream {
    constructor(maybeLength) {
      super();
      this.pos = 0;
      this.buffer = null;
      this.bufferLength = 0;
      this.eof = false;
      if (maybeLength) {
        this.ensureBuffer(maybeLength);
      }
    }
    get length() {
      return this.bufferLength;
    }
    get isEmpty() {
      while (!this.eof && this.bufferLength === 0) {
        this.readBlock();
      }
      return this.bufferLength === 0;
    }
    readBlock() {
      throw new Error("Abstract method DecodeStream.readBlock");
    }
    ensureBuffer(requested) {
      const buffer = this.buffer;
      if (requested <= this.bufferLength) {
        return buffer;
      }
      let newBuffer;
      const newLength = Math.max(this.bufferLength, 512);
      while (requested > newLength) {
        newLength <<= 1;
      }
      if (buffer) {
        newBuffer = new Uint8Array(newLength);
        newBuffer.set(buffer);
      } else {
        newBuffer = new Uint8Array(requested);
      }
      this.buffer = newBuffer;
      return newBuffer;
    }
    getByte() {
      let pos = this.pos;
      while (this.bufferLength <= pos) {
        if (this.eof) {
          return -1;
        }
        this.readBlock();
      }
      return this.buffer[this.pos++];
    }
    getBytes(length) {
      let pos = this.pos;
      if (length) {
        this.ensureBuffer(pos + length);
        const end = pos + length;
        while (!this.eof && this.bufferLength < end) {
          this.readBlock();
        }
        const bufEnd = Math.min(end, this.bufferLength);
        if (bufEnd - pos < length) {
          length = bufEnd - pos;
        }
      } else {
        while (!this.eof) {
          this.readBlock();
        }
      }
      const subarray = this.buffer.subarray(pos, this.bufferLength);
      this.pos = this.bufferLength;
      return subarray;
    }
    peekByte() {
      let peeked = this.getByte();
      if (peeked !== -1) {
        this.pos--;
      }
      return peeked;
    }
    peekBytes(length) {
      const bytes = this.getBytes(length);
      this.pos -= bytes.length;
      return bytes;
    }
    skip(n) {
      if (!n) {
        n = 1;
      }
      this.pos += n;
    }
    reset() {
      this.pos = 0;
    }
    moveStart() {
      this.buffer = this.buffer.subarray(this.pos);
      this.bufferLength = this.buffer.length;
      this.pos = 0;
    }
    makeSubStream(start, length, dict) {
      const end = start + length;
      while (this.bufferLength < end && !this.eof) {
        this.readBlock();
      }
      return new Stream(this.buffer, start, length, dict);
    }
  };
  var RUN_LENGTH_DECODE_MIN_LENGTH = 2;
  var RunLengthStream = class extends DecodeStream {
    constructor(stream) {
      super(stream.length);
      this.stream = stream;
    }
    readBlock() {
      const records = this.stream.getBytes(RUN_LENGTH_DECODE_MIN_LENGTH);
      if (!records || records.length === 0) {
        this.eof = true;
        return;
      }
      let buffer = this.buffer, bufferLength = this.bufferLength, i, j, n;
      for (i = 0, n = records.length; i < n; i++) {
        let count = records[i];
        if (count === 128) {
          break;
        }
        if (count < 128) {
          const newLength = bufferLength + count + 1;
          this.ensureBuffer(newLength);
          buffer = this.buffer;
          const records2 = this.stream.getBytes(count + 1);
          buffer.set(records2, bufferLength);
          bufferLength = newLength;
        } else {
          count = 257 - count;
          const value = this.stream.getByte();
          this.ensureBuffer(bufferLength + count);
          buffer = this.buffer;
          for (j = 0; j < count; j++) {
            buffer[bufferLength++] = value;
          }
        }
      }
      this.bufferLength = bufferLength;
    }
  };
  var LZWStream = class extends DecodeStream {
    constructor(stream, maybeLength, params) {
      super(maybeLength, params);
      this.stream = stream;
      this.dict = params;
      const earlyChange = this.dict.get("EarlyChange") || 1;
      this.predictor = this.dict.get("Predictor") || 1;
      this.colors = this.dict.get("Colors") || 1;
      this.bitsPerComponent = this.dict.get("BitsPerComponent") || 8;
      this.columns = this.dict.get("Columns") || 1;
      this.codeSize = 9;
      this.nextCode = 258;
      this.dictionary = [];
      for (let i = 0; i < 256; i++) {
        this.dictionary[i] = [i];
      }
      this.dictionary[256] = "clear";
      this.dictionary[257] = "eod";
      this.byte_buffer = [];
      this.bits_buffer = 0;
      this.bits_in_buffer = 0;
    }
    readBlock() {
      const { stream, bytes, dict } = this;
      let code, i, j;
      const earlyChange = dict.get("EarlyChange") || 1;
      const predictor = dict.get("Predictor") || 1;
      const colors = dict.get("Colors") || 1;
      const bpc = dict.get("BitsPerComponent") || 8;
      const columns = dict.get("Columns") || 1;
      while (true) {
        code = this.get_code();
        if (code === 257) {
          this.eof = true;
          return;
        }
        if (code === 256) {
          this.codeSize = 9;
          this.nextCode = 258;
          this.dictionary.length = 258;
          this.byte_buffer.length = 0;
          continue;
        }
        let new_entry;
        if (code < this.nextCode) {
          new_entry = this.dictionary[code];
        } else {
          new_entry = this.byte_buffer.slice();
          new_entry.push(new_entry[0]);
        }
        for (i = 0, j = new_entry.length; i < j; i++) {
          this.ensureBuffer(this.bufferLength + 1);
          this.buffer[this.bufferLength++] = new_entry[i];
        }
        if (this.byte_buffer.length > 0) {
          this.dictionary[this.nextCode++] = this.byte_buffer.concat(new_entry[0]);
        }
        this.byte_buffer = new_entry;
        if (this.nextCode === 511 && this.codeSize < 10 || this.nextCode === 1023 && this.codeSize < 11 || this.nextCode === 2047 && this.codeSize < 12) {
          this.codeSize++;
        }
      }
    }
    get_code() {
      let bits_in_buffer = this.bits_in_buffer;
      let bits_buffer = this.bits_buffer;
      while (bits_in_buffer < this.codeSize) {
        const next_byte = this.stream.getByte();
        if (next_byte === -1) {
          return 257;
        }
        bits_buffer = bits_buffer << 8 | next_byte;
        bits_in_buffer += 8;
      }
      const code = bits_buffer >> bits_in_buffer - this.codeSize & (1 << this.codeSize) - 1;
      this.bits_in_buffer = bits_in_buffer - this.codeSize;
      this.bits_buffer = bits_buffer & (1 << this.bits_in_buffer) - 1;
      return code;
    }
  };

  // src/core/crypto_stream.js
  var NullStream = class extends DecodeStream {
    readBlock() {
      this.eof = true;
    }
  };
  var IdentityStream = class extends DecodeStream {
    constructor(stream) {
      super(stream.length);
      this.stream = stream;
    }
    readBlock() {
      const chunk = this.stream.getBytes();
      if (!chunk || chunk.length === 0) {
        this.eof = true;
        return;
      }
      const buffer = this.ensureBuffer(this.bufferLength + chunk.length);
      buffer.set(chunk, this.bufferLength);
      this.bufferLength += chunk.length;
    }
  };
  var decryptAES = (data, key, iv) => {
    if (key.length === 0) {
      return data;
    }
    if (data.length === 0) {
      return data;
    }
    if (iv.length === 16) {
      return AES_DECRYPT_GCM(data, key, iv);
    }
    if (iv.length === 32) {
      const cbcIv = iv.subarray(0, 16);
      const hmac = iv.subarray(16);
      const hmacKey = key.subarray(0, 16);
      const cbcKey = key.subarray(16);
      return AES_DECRYPT_CBC(data, cbcKey, cbcIv, hmac, hmacKey);
    }
    throw new Error(`Unsupported AES IV length: ${iv.length}`);
  };
  var DecryptStream = class extends DecodeStream {
    constructor(stream, key, iv) {
      super(stream.length);
      this.stream = stream;
      this.key = key;
      this.iv = iv;
    }
    async readBlock() {
      const chunk = this.stream.getBytes();
      if (!chunk || chunk.length === 0) {
        this.eof = true;
        return;
      }
      await ensureAES();
      const data = decryptAES(chunk, this.key, this.iv);
      const buffer = this.ensureBuffer(this.bufferLength + data.length);
      buffer.set(data, this.bufferLength);
      this.bufferLength += data.length;
    }
  };

  // src/core/worker.js
  var WorkerMessageHandler22 = WorkerMessageHandler;
  return __toCommonJS(pdf_worker_exports);
})();
