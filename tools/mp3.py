# python mp3.py <out.mp3> < sound.wav: makes a small MP3 for the radio. Needs lameenc.
import io,sys,wave
import lameenc
w=wave.open(io.BytesIO(sys.stdin.buffer.read()));e=lameenc.Encoder();e.set_bit_rate(48);e.set_in_sample_rate(w.getframerate());e.set_channels(w.getnchannels());e.set_quality(2)
d=e.encode(w.readframes(w.getnframes()))+e.flush();open(sys.argv[1],'wb').write(d)
