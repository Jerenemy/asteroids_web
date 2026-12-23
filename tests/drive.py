"""Plays the game with a fixed seed, clock and script of keys, and fingerprints the screen as it goes.
The same file runs on a desktop and in the browser (compare.mjs); the fingerprints must be equal."""
import hashlib
import random

import pygame


class Keys(dict):
    def __missing__(self, key):
        return False


def drive(ticks, every=25):
    from engine import game_state
    from entities import UserSpaceship
    now, held, mouse = [0], Keys(), [False]
    pygame.time.get_ticks = lambda: now[0]
    pygame.key.get_pressed = lambda: held
    pygame.mouse.get_pressed = lambda *a: (mouse[0], False, False)
    random.seed(1979)
    script = random.Random(7)
    game = game_state.GameState(lives=3)
    prints, seen = [], set()
    for i in range(ticks):
        now[0] += 20
        mouse[0] = i == 300
        if i % 12 == 0:
            for key, chance in ((pygame.K_LEFT, .3), (pygame.K_RIGHT, .3), (pygame.K_UP, .35), (pygame.K_SPACE, 0)):
                held[key] = script.random() < chance
        held[pygame.K_SPACE] = game.state == "playing" and i % 6 < 3
        held[pygame.K_p] = i in (900, 960)
        held[pygame.K_j] = game.state == "new_high_score" and i % 10 < 5
        game.handle_events(); game.update_game(); game.handle_collisions(); game.render_game(); game.play_sounds()
        seen.add(game.state)
        if i % every == 0:
            # colour by colour: a browser may keep its pixels in another byte order
            screen = pygame.image.tobytes(pygame.display.get_surface(), "RGB")
            prints.append(f"{i} {game.state} {game.points} {game.current_level} {hashlib.sha1(screen).hexdigest()}")
    return prints + ["states " + " ".join(sorted(seen))]
