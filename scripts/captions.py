"""Set readable social captions at 1600 x 900, clear of titles and the bank gauge."""
from pathlib import Path
import sys

def social(track, dest, comparison=False):
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1600
PlayResY: 900
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Talk,Segoe UI,46,&H00FFFFFF,&H00FFFFFF,&H44091216,&H800B0D10,-1,0,0,0,100,100,0,0,1,2.4,2,2,64,64,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    entries = []
    if comparison:
        for x,label,col in [(400,'HOUSE OF THE DRAGON','F4F4F4'),(1200,'TRIPO2DRAGON','47CAFF')]:
            style = r'{\an5\pos(%d,44)\fs36\fsp3\bord0\shad0\c&H%s&}' % (x,col)
            entries.append('Dialogue: 0,0:00:00.00,0:00:04.00,Talk,,0,0,0,,'+style+label)
    for cue in Path(track).read_text(encoding='utf8').strip().split('\n\n')[1:]:
        times, *lines = cue.splitlines()
        a,b = times.split(' --> ')
        m,s = a.split(':')[1:]
        t = 60*int(m)+float(s)
        position = r'{\an8\pos(800,65)}' if 7<=t<10 or t>=112 else ''
        if comparison and t<4:
            position = r'{\an5\pos(800,852)\bord0\shad0}'
        words = r'\N'.join(lines)
        entries.append(f'Dialogue: 0,{a[1:-1]},{b[1:-1]},Talk,,0,0,0,,{position}{words}')
    Path(dest).write_bytes((header+'\n'.join(entries)+'\n').encode())

if __name__ == '__main__':
    social(*sys.argv[1:])
