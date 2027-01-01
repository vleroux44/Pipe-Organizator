from pathlib import Path
import json,shutil,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('dist')
out=root/'worker'/'index.js'
out.parent.mkdir(exist_ok=True,parents=True)
out.write_text(Path('server.mjs').read_text()+'\nconst CATALOG='+json.dumps(Path('variantes.csv').read_text(),ensure_ascii=False)+'\nconst HTML='+json.dumps(Path('index.html').read_text(),ensure_ascii=False)+'\n')
shutil.copytree('drizzle',root/'drizzle',dirs_exist_ok=True)
