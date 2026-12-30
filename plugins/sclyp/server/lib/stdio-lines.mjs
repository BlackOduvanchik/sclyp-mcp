
export const REQUEST_LIMIT_BYTES = 32 * 1024 * 1024;

export function readLines(input, { onLine, onTooLong, onEnd }) {
  let parts = [], bytes = 0, first = true;
  const endLine = () => {
    const line = Buffer.concat(parts, bytes).toString("utf8");
    parts = []; bytes = 0;
    onLine(first && line.startsWith("\uFEFF") ? line.slice(1) : line);
    first = false;
  };
  const read = (chunk) => {
    for (let start = 0; start < chunk.length;) {
      const end = chunk.indexOf(10, start);
      const part = chunk.subarray(start, end === -1 ? chunk.length : end);
      if (bytes + part.length > REQUEST_LIMIT_BYTES) {
        parts = [];
        input.off("data", read); input.off("end", finish); input.pause();
        onTooLong(); onEnd();
        return;
      }
      parts.push(part); bytes += part.length;
      if (end === -1) return;
      endLine();
      start = end + 1;
    }
  };
  const finish = () => { if (bytes) endLine(); onEnd(); };
  input.on("data", read);
  input.on("end", finish);
}

export const REQUEST_TOO_LONG = Object.freeze({ jsonrpc: "2.0", id: null,
  error: Object.freeze({ code: -32600, message: "Invalid Request: a message is longer than 32 MB. The connection is closed" }) });
