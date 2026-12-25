from sqlalchemy import desc, func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database.models import TranslationRecord


def save_translation(
    db: Session,
    original_text: str,
    translated_text: str,
    source_language: str = "hi",
    target_language: str = "en",
    status: str = "translated",
) -> TranslationRecord:
    record = TranslationRecord(
        original_text=original_text,
        translated_text=translated_text,
        source_language=source_language,
        target_language=target_language,
        status=status,
    )
    try:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record
    except SQLAlchemyError:
        db.rollback()
        raise


def list_translations(
    db: Session,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[TranslationRecord], int]:
    total = db.scalar(select(func.count()).select_from(TranslationRecord)) or 0
    stmt = (
        select(TranslationRecord)
        .order_by(desc(TranslationRecord.created_at), desc(TranslationRecord.id))
        .offset(offset)
        .limit(limit)
    )
    records = list(db.scalars(stmt).all())
    return records, total


def get_translation(db: Session, translation_id: int) -> TranslationRecord | None:
    return db.get(TranslationRecord, translation_id)


def delete_translation(db: Session, translation_id: int) -> bool:
    record = db.get(TranslationRecord, translation_id)
    if record is None:
        return False
    try:
        db.delete(record)
        db.commit()
        return True
    except SQLAlchemyError:
        db.rollback()
        raise
