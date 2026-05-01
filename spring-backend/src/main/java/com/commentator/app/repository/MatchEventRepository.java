package com.commentator.app.repository;

import com.commentator.app.model.MatchEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface MatchEventRepository extends MongoRepository<MatchEvent, String> {
    List<MatchEvent> findByMatchIdOrderByTimestampDesc(String matchId);
}
