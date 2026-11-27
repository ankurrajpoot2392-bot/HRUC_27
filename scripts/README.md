# Scripts

Developer and repository automation.

See the root `README.md` and `governance/repository-structure.json` for repository rules.

Run `python scripts/test_establishment_seed.py` to check establishment imports,
independent titles, `NA` fallbacks, ID preservation, legacy backfilling, and repeat
execution using SQLite. These offline checks supplement SQL Server syntax parsing
and the database project build; deployment still needs validation on SQL Server.
