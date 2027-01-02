// Where the speech model lives and what its outputs stand for, shared with its worker.

export const MODEL = 'https://huggingface.co/mnaoizyyy/charsiu-js-models/resolve/d22b7e9b99d5fb2bed3e10fa8014917c2a4403dd/japanese-hubert-base-phoneme-ctc/model_quantized.onnx';

/** Kept apart from the app's own cache, so that updates do not throw the download away. */
export const STORE = 'michi-voice';

/** What the download costs, in MB. */
export const SIZE = 130;

// In the order of the model's outputs.
export const VOCAB = ['PAD', 'UNK', 'SOS', 'EOS', 'a', 'i', 'u', 'e', 'o', 'I', 'U', 'k', 'g', 's', 'z', 't', 'd', 'n', 'h', 'b', 'p', 'm', 'y', 'r', 'w', 'f', 'j', 'v', 'N', 'cl', 'sh', 'ch', 'ts', 'ky', 'gy', 'hy', 'by', 'py', 'my', 'ny', 'ry', 'fy', 'dy', 'kw', 'gw', 'pau', 'sil'];
