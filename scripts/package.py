from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
output=root/'dist/assets/Touchline_Node_Project.zip'
with ZipFile(output,'w',ZIP_DEFLATED) as archive:
    for file in sorted(root.rglob('*')):
        rel=file.relative_to(root)
        if not file.is_file() or file==output:
            continue
        if any(part in {'.git','.openai','node_modules','data','backups'} or part.startswith('.sites') for part in rel.parts):
            continue
        if file.name.startswith('.env') and file.name!='.env.example':
            continue
        if file.suffix in {'.log','.sqlite'} or '.sqlite-' in file.name:
            continue
        archive.write(file,Path('Touchline')/rel)
print(output)
