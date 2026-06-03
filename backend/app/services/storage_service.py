from app.storage.local_data_lake import LocalDataLake

_data_lake: LocalDataLake | None = None


def get_data_lake() -> LocalDataLake:
    global _data_lake
    if _data_lake is None:
        _data_lake = LocalDataLake()
    return _data_lake
