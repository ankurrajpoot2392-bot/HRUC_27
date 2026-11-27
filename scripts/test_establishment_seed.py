"""Offline relational checks for the establishment seed using SQLite.

Execute the seed's SELECT/UPDATE/INSERT statements with small dialect adaptations.
These checks supplement the DACPAC build and SQL Server syntax parser; they do not
replace publishing to an isolated SQL Server database.
"""

from pathlib import Path
import re
import sqlite3
import unittest


ROOT = Path(__file__).resolve().parents[1]
SEEDS = ROOT / "data/sql/HRUC.StaffRecruitment.Database/Scripts/PostDeployment/Seed"


def seed_text(filename):
    return (SEEDS / filename).read_text(encoding="utf-8-sig")


def sqlite_sql(statement):
    statement = re.sub(r"\bN'", "'", statement)
    statement = statement.replace("@ResolvedEstablishments", "ResolvedEstablishments")
    statement = statement.replace("@Source", "SeedSource")
    statement = statement.replace(" WITH (UPDLOCK, HOLDLOCK)", "")
    return statement.replace("ISNULL(", "IFNULL(")


class EstablishmentSeedTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("ATTACH DATABASE ':memory:' AS staffing")
        self.db.create_function("CONCAT", -1, lambda *v: "".join(str(x) for x in v if x is not None))
        self.timestamp = 0

        def next_timestamp():
            self.timestamp += 1
            return str(self.timestamp)

        self.db.create_function("SYSUTCDATETIME", 0, next_timestamp)
        pair_pattern = r"^\s*\('((?:''|[^'])*)',\s*N'((?:''|[^'])*)'"

        def pairs(filename):
            return [tuple(v.replace("''", "'") for v in row)
                    for row in re.findall(pair_pattern, seed_text(filename), re.M)]

        masters = {
            "JobTitle": ("JobTitleId", ["JobTitleName"],
                         [(v.replace("''", "'"),) for v in re.findall(
                             r"^\s*\(N'((?:''|[^'])*)'\)[,;]", seed_text("19_JobTitle.sql"), re.M)]),
            "TypeOfStaff": ("TypeOfStaffId", ["TypeOfStaffCode", "TypeOfStaffName"], pairs("20_TypeOfStaff.sql")),
            "Department": ("DepartmentId", ["DepartmentCode", "DepartmentName"], pairs("11_Department.sql")),
            "CostCentre": ("CostCentreId", ["CostCentreCode", "CostCentreName"], pairs("13_CostCentre.sql")),
            "Location": ("LocationId", ["LocationCode", "LocationName"], re.findall(
                r"^\s*\((\d+),\s*N'([^']*)'", seed_text("17_Location.sql"), re.M)),
        }
        ids = {}
        for table, (key, columns, rows) in masters.items():
            fields = [key + " INTEGER PRIMARY KEY"] + [c + " TEXT COLLATE NOCASE" for c in columns]
            self.db.execute(f"CREATE TABLE staffing.{table} ({', '.join(fields)})")
            values = [(i, *row) for i, row in enumerate(rows, 1)]
            placeholders = ", ".join("?" for _ in range(len(columns) + 1))
            self.db.executemany(f"INSERT INTO staffing.{table} VALUES ({placeholders})", values)
            ids[table] = {row[0]: i for i, row in enumerate(rows, 1)}

        self.db.execute("""CREATE TABLE staffing.LocationDepartmentCostCentre
            (LocationDepartmentCostCentreId INTEGER PRIMARY KEY,
             LocationId INTEGER, DepartmentId INTEGER, CostCentreId INTEGER)""")
        mappings = re.findall(r"^\s*\('([^']+)',\s*'([^']+)',\s*'([^']+)'\)",
                              seed_text("18_LocationDepartmentCostCentre.sql"), re.M)
        self.db.executemany("INSERT INTO staffing.LocationDepartmentCostCentre VALUES (?,?,?,?)", [
            (i, ids["Location"][loc], ids["Department"][dep], ids["CostCentre"][cost])
            for i, (loc, dep, cost) in enumerate(mappings, 1)
        ])
        self.db.execute("""CREATE TABLE SeedSource
            (EstablishmentNumber TEXT PRIMARY KEY, JobTitleName TEXT, AccountCode TEXT,
             SourceStaffType TEXT, SourceCostSite TEXT, SourceDepartment TEXT)""")
        self.script = seed_text("15_EstablishmentNumber.sql")
        for statement in re.findall(r"INSERT INTO @Source\b.*?;", self.script, re.S):
            self.db.execute(sqlite_sql(statement))
        self.db.execute("""CREATE TABLE ResolvedEstablishments
            (EstablishmentNumber TEXT PRIMARY KEY, JobTitle TEXT NOT NULL,
             TypeOfStaffId INTEGER NOT NULL, LocationDepartmentCostCentreId INTEGER, AccountCode TEXT)""")
        self.db.execute("""CREATE TABLE staffing.EstablishmentNumber
            (EstablishmentNumberId INTEGER PRIMARY KEY, EstablishmentNumber TEXT NOT NULL UNIQUE,
             JobTitle TEXT NOT NULL DEFAULT 'NA', JobTitleId INTEGER, TypeOfStaffId INTEGER NOT NULL,
             LocationDepartmentCostCentreId INTEGER, AccountCode TEXT, Description TEXT,
             IsActive INTEGER NOT NULL DEFAULT 1, ModifiedUtc TEXT)""")

    def run_seed(self):
        # SQL Server places the target alias before FROM; SQLite puts it after UPDATE.
        updates = re.findall(
            r"UPDATE E\s+SET (.*?)\s+FROM \[staffing\]\.\[EstablishmentNumber\] AS E\s+"
            r"INNER JOIN (.*?)\s+ON (.*?)\s+WHERE (.*?);", self.script, re.S)

        def update(parts):
            assignments, source, join, condition = parts
            assignments = re.sub(r"\bE\.(\w+)\s*=", r"\1 =", assignments)
            statement = (f"UPDATE staffing.EstablishmentNumber AS E SET {assignments} "
                         f"FROM {source} WHERE {join} AND ({condition});")
            self.db.execute(sqlite_sql(statement))

        update(updates[0])
        self.db.execute("DELETE FROM ResolvedEstablishments")
        resolution = re.search(r"INSERT INTO @ResolvedEstablishments\b.*?;", self.script, re.S).group(0)
        self.db.execute(sqlite_sql(resolution))
        update(updates[1])
        insertion = re.search(r"INSERT INTO \[staffing\]\.\[EstablishmentNumber\]\s*\(.*?;",
                              self.script, re.S).group(0)
        self.db.execute(sqlite_sql(insertion))

    def records(self):
        return self.db.execute("SELECT * FROM staffing.EstablishmentNumber ORDER BY EstablishmentNumberId").fetchall()

    def test_imports_all_seed_posts_and_reruns_without_changes(self):
        self.run_seed()
        self.assertEqual(1601, len(self.records()))
        self.assertEqual(912, self.db.execute("SELECT COUNT(*) FROM staffing.EstablishmentNumber "
                                            "WHERE LocationDepartmentCostCentreId IS NULL").fetchone()[0])
        before = self.records()
        self.run_seed()
        self.assertEqual(before, self.records())

    def test_repeated_title_names_are_independent(self):
        self.run_seed()
        self.db.execute("UPDATE SeedSource SET JobTitleName = 'New Maths Post Title' WHERE EstablishmentNumber = '8'")
        self.run_seed()
        titles = dict(self.db.execute("SELECT EstablishmentNumber, JobTitle FROM staffing.EstablishmentNumber "
                                      "WHERE EstablishmentNumber IN ('8','16')"))
        self.assertEqual({"8": "New Maths Post Title", "16": "Lecturer - Maths"}, titles)

    def test_blank_titles_use_na(self):
        self.db.execute("UPDATE SeedSource SET JobTitleName = '   ' WHERE EstablishmentNumber = '8'")
        self.run_seed()
        self.assertEqual(6, self.db.execute("SELECT COUNT(*) FROM staffing.EstablishmentNumber WHERE JobTitle = 'NA'").fetchone()[0])

    def test_existing_ids_and_known_mappings_are_preserved(self):
        self.db.execute("""INSERT INTO staffing.EstablishmentNumber
            (EstablishmentNumberId, EstablishmentNumber, TypeOfStaffId, LocationDepartmentCostCentreId)
            VALUES (7000, '1', 1, 1), (8000, '8', 1, NULL)""")
        self.run_seed()
        records = dict(self.db.execute("SELECT EstablishmentNumber, EstablishmentNumberId "
                                       "FROM staffing.EstablishmentNumber WHERE EstablishmentNumber IN ('1','8')"))
        self.assertEqual({"1": 7000, "8": 8000}, records)
        self.assertEqual(1, self.db.execute("SELECT LocationDepartmentCostCentreId FROM staffing.EstablishmentNumber "
                                          "WHERE EstablishmentNumber = '1'").fetchone()[0])
        self.assertEqual("Lecturer - Maths", self.db.execute("SELECT JobTitle FROM staffing.EstablishmentNumber "
                                                           "WHERE EstablishmentNumber = '8'").fetchone()[0])

    def test_legacy_posts_outside_seed_keep_their_title(self):
        title_id = self.db.execute("SELECT JobTitleId FROM staffing.JobTitle WHERE JobTitleName = 'Lecturer - Maths'").fetchone()[0]
        self.db.execute("""INSERT INTO staffing.EstablishmentNumber
            (EstablishmentNumber, JobTitleId, TypeOfStaffId) VALUES ('CUSTOM', ?, 1)""", (title_id,))
        self.run_seed()
        self.assertEqual("Lecturer - Maths", self.db.execute("SELECT JobTitle FROM staffing.EstablishmentNumber "
                                                           "WHERE EstablishmentNumber = 'CUSTOM'").fetchone()[0])
        before = self.records()
        self.run_seed()
        self.assertEqual(before, self.records())


if __name__ == "__main__":
    unittest.main()
