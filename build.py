from pathlib import Path
js='/*'+Path('LICENSE-three.txt').read_text()+'*/\n'+'\n'.join(Path(n+'.js').read_text() for n in ('three.min','layout','placement','optimize','app','projects','variants','scene'))
Path('index.html').write_text(Path('interface.html').read_text().replace('VARIANT_DATA',Path('variantes.csv').read_text().replace('<','&lt;')).replace('CSV_DATA',Path('tuyaux.csv').read_text(encoding='utf-8-sig')).replace('JS_CODE',js+'\nstartApp()'))
