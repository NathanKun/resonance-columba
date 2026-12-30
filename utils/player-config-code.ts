import { ROLE_RESONANCE_SKILLS } from "@/data/RoleResonanceSkills";
import type { OnegraphMultiConfig } from "@/hooks/useOnegraphMultiConfig";
import { PlayerConfig } from "@/interfaces/player-config";
import { isValidPlayerConfig, mergePlayerConfigs } from "@/utils/player-config-utils";

const CODE_PREFIX = "COLUMBA1:";

const bytesToBase64Url = (bytes: Uint8Array): string => {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    for (let j = 0; j < chunk.length; j++) {
      binary += String.fromCharCode(chunk[j]);
    }
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};

const base64UrlToBytes = (value: string): Uint8Array<ArrayBuffer> => {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const transformBytes = async (
  stream: CompressionStream | DecompressionStream,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> => {
  const writer = stream.writable.getWriter();
  const [buffer] = await Promise.all([
    new Response(stream.readable).arrayBuffer(),
    (async () => {
      await writer.write(bytes);
      await writer.close();
    })(),
  ]);
  return new Uint8Array(buffer);
};

const compressBytes = (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  transformBytes(new CompressionStream("gzip"), bytes);

const decompressBytes = (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  transformBytes(new DecompressionStream("gzip"), bytes);

const removeUnknownRoles = (config: Record<string, unknown>): Record<string, unknown> => {
  const rawRoles = config.roles;
  if (!rawRoles || typeof rawRoles !== "object" || Array.isArray(rawRoles)) {
    return config;
  }

  const roles = Object.fromEntries(
    Object.entries(rawRoles as Record<string, unknown>).filter(([role]) =>
      Object.prototype.hasOwnProperty.call(ROLE_RESONANCE_SKILLS, role),
    ),
  );
  return { ...config, roles };
};

const validateConfig = (parsed: unknown): PlayerConfig => {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
    throw new Error("player config must be a non-empty object");
  }

  const merged = mergePlayerConfigs(removeUnknownRoles(parsed as Record<string, unknown>));
  if (!isValidPlayerConfig(merged)) {
    throw new Error("invalid player config");
  }

  return merged;
};

const stripSyncId = (config: PlayerConfig): PlayerConfig => {
  const sanitized = { ...config };
  delete sanitized.nanoid;
  return sanitized;
};

const sanitizeOnegraphMultiConfig = (value: unknown): OnegraphMultiConfig => {
  if (!Array.isArray(value)) {
    throw new Error("invalid onegraph multi config");
  }

  return value.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error("invalid onegraph multi config");
    }
    const { id, name, data } = item as Record<string, unknown>;
    if (
      typeof id !== "string" ||
      typeof name !== "string" ||
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      throw new Error("invalid onegraph multi config");
    }

    const merged = mergePlayerConfigs(data);
    if (!isValidPlayerConfig(merged)) {
      throw new Error("invalid onegraph multi config");
    }
    return {
      id,
      name,
      data: {
        bargain: merged.bargain,
        returnBargain: merged.returnBargain,
        onegraph: merged.onegraph,
      },
    };
  });
};

const isVersionedCodePayload = (
  parsed: unknown,
): parsed is { version: 2; playerConfig: unknown; onegraphMultiConfig: unknown } =>
  !!parsed &&
  typeof parsed === "object" &&
  !Array.isArray(parsed) &&
  (parsed as Record<string, unknown>).version === 2 &&
  "playerConfig" in (parsed as Record<string, unknown>);

export const applyImportedPlayerConfig = (imported: PlayerConfig, current: PlayerConfig): PlayerConfig => {
  const sanitized = stripSyncId(imported);
  if (current.nanoid !== undefined) {
    return { ...sanitized, nanoid: current.nanoid };
  }
  return sanitized;
};

export const applyImportedOnegraphMultiConfig = (
  imported: OnegraphMultiConfig | undefined,
  current: OnegraphMultiConfig,
): OnegraphMultiConfig => {
  return imported && imported.length > 0 ? imported : current;
};

export interface DecodedPlayerConfigCode {
  playerConfig: PlayerConfig;
  onegraphMultiConfig?: OnegraphMultiConfig;
}

export const encodePlayerConfigCode = async (
  config: PlayerConfig,
  onegraphMultiConfig?: OnegraphMultiConfig,
): Promise<string> => {
  const payload =
    onegraphMultiConfig === undefined
      ? stripSyncId(config)
      : {
          version: 2,
          playerConfig: stripSyncId(config),
          onegraphMultiConfig,
        };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = await compressBytes(bytes);
  return CODE_PREFIX + bytesToBase64Url(compressed);
};

export const decodePlayerConfigCodePayload = async (code: string): Promise<DecodedPlayerConfigCode> => {
  const normalizedCode = code.trim();
  if (!normalizedCode.startsWith(CODE_PREFIX)) {
    throw new Error("invalid config code prefix");
  }

  const payload = normalizedCode.slice(CODE_PREFIX.length).replace(/\s+/g, "");
  if (!payload) {
    throw new Error("empty config code payload");
  }

  // atob throws InvalidCharacterError on non-base64 characters, and gzip
  // decompression fails with "unexpected end of file" when the code was
  // truncated in transit; surface both as one friendly, actionable error.
  let parsed: unknown;
  try {
    const compressed = base64UrlToBytes(payload);
    const decompressed = new TextDecoder().decode(await decompressBytes(compressed));
    parsed = JSON.parse(decompressed);
  } catch (e) {
    console.error(e);
    throw new Error("config code is corrupted or truncated");
  }

  if (isVersionedCodePayload(parsed)) {
    return {
      playerConfig: stripSyncId(validateConfig(parsed.playerConfig)),
      onegraphMultiConfig: sanitizeOnegraphMultiConfig(parsed.onegraphMultiConfig),
    };
  }

  return { playerConfig: stripSyncId(validateConfig(parsed)) };
};

export const decodePlayerConfigCode = async (code: string): Promise<PlayerConfig> => {
  return (await decodePlayerConfigCodePayload(code)).playerConfig;
};
