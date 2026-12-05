package br.com.consigport.adapters.in.web.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * One page of beneficiaries of the search, in the shape of the public contract.
 *
 * @param items the beneficiaries of the page
 * @param page the zero-based page
 * @param size the items per page
 * @param totalElements how many beneficiaries match the filter
 * @param totalPages how many pages the result has
 */
@Schema(requiredProperties = {"items", "page", "size", "totalElements", "totalPages"})
public record BeneficiaryPageResponse(
    List<BeneficiarySummaryResponse> items,
    int page,
    int size,
    long totalElements,
    int totalPages) {}
