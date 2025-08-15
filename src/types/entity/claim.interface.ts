export enum Category {
    THIRD_PARTY_UNKNOWN = "third_party_unknown",
    THIRD_PARTY_FRAUD = "third_party_fraud",
    THIRD_PARTY_SCAM = "third_party_scam",
}

export interface ClaimPayload {
    metadata: Omit<ClaimMetaData, 'dataProviderSanitized'>;
    data: ClaimData
    evidence: ClaimEvidence[]
}

export interface ClaimEvidence {
    type: EvidenceType;
    url: string;
    dataToVerify: any[];
    notes?: string[] | undefined
}

export interface AdditionalData {
    domain?: string
    [key: string]: unknown;
}

export interface ClaimMetaData {
    correlationId: string;
    domainObjectVersion: number;
    dataProvider: string;
    dataProviderSanitized: string;
    sourceDataType: DataSource;
    sourceDataService: string;
    sourceApplication: string;
}

export interface ClaimData {
    address: string;
    category?: string | Category
    actorId?: number;
    doNotLoad?: boolean;
    blockchain?: string | undefined;
    asset?: string | undefined;
    addressNotes?: string[] | undefined;
    actorNotes?: string[] | undefined;
    additionalData?: AdditionalData | undefined;
}

export enum DataSource {
    CSV = "CSV",
    JSON = "JSON",
    API = "API",
}

export enum EvidenceType {
    CSV = "CSV",
    JSON = "JSON",
    SQL_QUERY = "SQL_QUERY"
}