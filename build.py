from pathlib import Path
js='/*'+Path('LICENSE-three.txt').read_text()+'*/\n'+'\n'.join(Path(n+'.js').read_text() for n in ('three.min','layout','optimize','app','projects','scene'))
Path('Organizator.html').write_text(Path('interface.html').read_text().replace('CSV_DATA',Path('tuyaux.csv').read_text(encoding='utf-8-sig')).replace('JS_CODE',js+'\nstartApp()'))
