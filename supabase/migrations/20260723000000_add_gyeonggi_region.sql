-- AI 코스생성/계획짜기 지역 목록에 경기도를 추가한다. enum 값 추가는
-- Postgres에서 안전하게 지원되는 연산이라 트랜잭션 내 마이그레이션으로 처리.
alter type region add value if not exists '경기도';
