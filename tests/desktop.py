"""The game as it runs on a desktop, driven by drive.py: python tests/desktop.py <folder of asteroids.zip, unpacked> <ticks>"""
import os
import sys
from pathlib import Path
from types import SimpleNamespace

os.environ.update(SDL_VIDEODRIVER="dummy", SDL_AUDIODRIVER="dummy")
import pygame

here = Path(__file__).resolve().parent
sys.path[:0] = [sys.argv[1], str(here)]
pygame.init()
pygame.display.Info = lambda: SimpleNamespace(current_w=1457, current_h=945)     # a window of 1165 x 756
font = pygame.font.SysFont
pygame.font.SysFont = lambda name, size: pygame.font.Font(str(here.parent / "game" / "keyboard.ttf"), size) if name == "keyboard" else font(name, size)
os.chdir(sys.argv[1])
from drive import drive
print("\n".join(line for line in drive(int(sys.argv[2])) if line))
