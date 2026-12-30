@echo off
title Specials Image Studio - Local Preview
cd /d "%~dp0"
echo Abriendo Specials Image Studio en http://localhost:8095 ...
start "" "http://localhost:8095"
python -m http.server 8095
