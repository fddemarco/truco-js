"""The word game at the table: the platform's `TableGame` playing `app.wordboard`'s rules.

- `schemas.py`: the create request, the move and the view (extending the platform's).
- `session.py`: `WordboardSession`, the seats and the setup from a create request.

Imports the platform and the word game's rules, never another game's (`tests/test_layers.py`).
"""
