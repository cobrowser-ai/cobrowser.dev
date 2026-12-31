# A look at the recording: the frame just before each next step.
import json,subprocess,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'.work'))
s=json.load(open('story.json'));f=s['frames'];st=s['steps']
p=[[g['name'] for g in f if g['t']<=s['t0']+x['t']-.15][-1] for x in st[1:]]
n=len(p);a=[y for q in p for y in('-i','frames/'+q)]
lay='|'.join(f"{'0' if i%2==0 else 'w0'}_{'+'.join(['h0']*(i//2)) or '0'}" for i in range(n))
subprocess.run(['ffmpeg','-y','-v','error',*a,'-filter_complex',''.join(f'[{i}]scale=960:-2[v{i}];' for i in range(n))+''.join(f'[v{i}]' for i in range(n))+f'xstack=inputs={n}:layout={lay}:fill=white','-frames:v','1','sheet.png'],check=True)
