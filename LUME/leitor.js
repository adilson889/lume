/* Leitor de .docx (Word): le o texto do ficheiro no proprio aparelho, sem enviar nada para fora.
   Um .docx e um zip; o texto esta em word/document.xml. */
(function () {
  "use strict";
  function u16(b, i) { return b[i] | (b[i + 1] << 8) }
  function u32(b, i) { return (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0 }
  async function inflar(bytes) {
    var s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function entrada(b, nome) {
    var fim = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) { if (u32(b, i) === 0x06054b50) { fim = i; break } }
    if (fim < 0) throw new Error("zip");
    var n = u16(b, fim + 10), p = u32(b, fim + 16);
    for (var k = 0; k < n; k++) {
      if (u32(b, p) !== 0x02014b50) break;
      var met = u16(b, p + 10), tc = u32(b, p + 20), nl = u16(b, p + 28), el = u16(b, p + 30), cl = u16(b, p + 32), lo = u32(b, p + 42);
      var nm = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
      if (nm === nome) {
        var ini = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28), dados = b.subarray(ini, ini + tc);
        return met === 0 ? dados : inflar(dados);
      }
      p += 46 + nl + el + cl;
    }
    throw new Error("sem " + nome);
  }
  function xmlParaTexto(x) {
    return x.replace(/<w:tab\/>/g, "\t").replace(/<w:(br|cr)\/>/g, "\n").replace(/<\/w:p>/g, "\n")
      .replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim();
  }
  window.lumeLerDocx = async function (ficheiro) {
    var b = new Uint8Array(await ficheiro.arrayBuffer());
    var xml = new TextDecoder().decode(await entrada(b, "word/document.xml"));
    return xmlParaTexto(xml);
  };
})();
