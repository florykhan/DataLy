import uuid


def new_dataset_id() -> str:
    return str(uuid.uuid4())
