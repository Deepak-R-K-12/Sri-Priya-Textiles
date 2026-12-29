package com.sripriya.textiles.event;

import com.sripriya.textiles.model.CustomerOrder;

public record OrderPlacedEvent(CustomerOrder order) {
}
