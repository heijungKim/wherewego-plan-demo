-- Fills in the last few 시/도 that had no representative city yet (세종,
-- 경기도, 충청북도, 충청남도), so every province has at least one region.
alter type region add value if not exists '세종';
alter type region add value if not exists '수원';
alter type region add value if not exists '청주';
alter type region add value if not exists '천안';
