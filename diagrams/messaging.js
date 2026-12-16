window.DIAGRAMS = window.DIAGRAMS || {};
window.DIAGRAMS.messaging = {
 1:{"t":"cmp","title":"Queue vs stream","a":["Queue","Consumed and removed","Work distribution"],"b":["Stream (log)","Retained, replayable","Many readers"]},
 3:{"t":"flow","title":"Pub/sub fan-out","n":["Publisher","Topic","Queue A / B / C","Independent consumers"],"e":["","",""]},
 4:{"t":"loop","title":"Retry until acked","n":["Deliver","Process","Ack?","Redeliver"],"c":"Duplicates -> idempotent consumer"},
 6:{"t":"tiers","title":"Kafka layout","rows":[["Consumer group (1 consumer per partition)"],["Topic partitions (ordered logs)"],["Brokers (leader + replicas)"]],"lab":["","",""]},
 7:{"t":"flow","title":"Durable write","n":["Producer acks=all","Leader","Replicas in ISR","Ack when min ISR met"],"e":["","",""]},
 9:{"t":"flow","title":"Rebalance","n":["Member joins or leaves","Coordinator reassigns","Consume pauses","Resume from offsets"],"e":["","",""]},
 13:{"t":"flow","title":"RabbitMQ routing","n":["Producer","Exchange","Binding + key","Queue","Consumer"],"e":["","","",""]},
 18:{"t":"flow","title":"SQS message life","n":["Receive","Invisible while processing","Delete = done","Timeout = redelivery, DLQ after N"],"e":["","",""]},
 22:{"t":"flow","title":"Transactional outbox","n":["Business change + outbox row (one txn)","Relay / CDC","Broker","Consumers"],"e":["","",""]},
 23:{"t":"flow","title":"Retry and DLQ","n":["Failure","Backoff retries","Max retries","Dead-letter queue","Inspect + redrive"],"e":["","","",""]},
 27:{"t":"flow","title":"CDC pipeline","n":["Database log","Debezium","Kafka topics","Search / warehouse / cache"],"e":["","",""]},
 28:{"t":"flow","title":"Schema registry","n":["Producer registers schema","Registry checks compatibility","Message carries schema ID","Consumer fetches schema"],"e":["","",""]}
};
