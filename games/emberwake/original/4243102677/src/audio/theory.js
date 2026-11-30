// Pitch helpers and the pentatonic material the music is written in.

export const mtof = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Scale degrees in semitones above D.
export const D_GONG = [0, 2, 4, 7, 9]; // D E F# A B: the standard 21-string guzheng tuning
export const D_YU = [0, 3, 5, 7, 10]; // D F G A C: the minor pentatonic of the night

// Every MIDI note in [low, high] that belongs to a D-rooted scale.
export function scaleNotes(degrees, low, high) {
  const notes = [];
  for (let midi = low; midi <= high; midi++) if (degrees.includes((midi - 2) % 12)) notes.push(midi);
  return notes;
}
