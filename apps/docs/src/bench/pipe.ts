/** An answer waiting for its turn on the connection. */
interface Answer {
  body: Buffer;
  /** From the request's `priority` header, 0 (most urgent) to 7; see `urgencyOf`. */
  urgency: number;
  write: (chunk: Buffer) => void;
  end: () => void;
}

/** About what one TCP packet carries. */
const PACKET = 1460;

/**
 * The bytes of every answer in flight, sent in the order an HTTP/2 server that honors
 * priorities would: the most urgent answer first, and equals a packet at a time in turns.
 */
export class Pipe {
  private waiting: Array<Answer & { at: number }> = [];

  /** Queues an answer. Calling the result drops what is left of it. */
  add(answer: Answer): () => void {
    const entry = { ...answer, at: 0 };
    this.waiting.push(entry);
    return () => {
      this.waiting = this.waiting.filter((other) => other !== entry);
    };
  }

  get idle(): boolean {
    return this.waiting.length === 0;
  }

  /** Sends whole packets until `bytes` are used up. Returns what is left, below 0 if the last packet went over. */
  send(bytes: number): number {
    let left = bytes;
    while (left > 0 && this.waiting.length > 0) {
      const urgency = Math.min(...this.waiting.map((answer) => answer.urgency));
      const next = this.waiting.findIndex((answer) => answer.urgency === urgency);
      const [answer] = this.waiting.splice(next, 1);
      const packet = answer.body.subarray(answer.at, answer.at + PACKET);
      if (packet.length > 0) answer.write(packet);
      answer.at += packet.length;
      left -= packet.length;
      if (answer.at < answer.body.length) this.waiting.push(answer);
      else answer.end();
    }
    return left;
  }
}

/** The urgency a `priority` header asks for. RFC 9218 section 4.1: 0 to 7, and 3 when absent. */
export function urgencyOf(header: string | undefined): number {
  return Number(/(?:^|[,\s])u=([0-7])/.exec(header ?? "")?.[1] ?? 3);
}
