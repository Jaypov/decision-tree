import { ClaimPayload, ClaimData, ClaimEvidence, ClaimMetaData } from "./claim.interface";

export class ClaimEntity {
    metadata: ClaimMetaData;
    data: ClaimData;
    evidence: ClaimEvidence[];

    constructor(payload: ClaimPayload) {
        const dataProviderSanitized = ClaimEntity.sanitizeProviderName(payload.metadata.dataProvider)
        this.metadata = { ...payload.metadata, dataProviderSanitized };
        this.data = payload.data;
        this.evidence = payload.evidence;
        if (!this.evidence) this.evidence = [];
        if (!this.data.addressNotes) this.data.addressNotes = [];
        if (!this.data.actorNotes) this.data.actorNotes = [];

        // [TODO] - Remove this when the assassin-http-client library is updated to handle URLs without protocols
        // Ensure the URL starts with http:// or https:// otherwise the actor name generation will fail (will generate a random id instaead of creating actor with domain name)
        // At time of wirting the assassin-http-client library can not handle URLs without http:// or https://
        // if the protocol is missing it will generate scams with a uid like [Scam - 12345678] instead of [Scam - dodgy.com]
        // This is a clean fix however, the assassin-http-client library should be updated to handle URLs without protocols
        if (this.data.additionalData && this.data.additionalData.domain) {
            const url = this.data.additionalData.domain;
            if (!/^https?:\/\//i.test(url)) this.data.additionalData.domain = `https://${url}`;
        }
    }


    get sanatizedProviderName(): string {
        return ClaimEntity.sanitizeProviderName(this.metadata.dataProvider);
    }

    /**
     * Sanitizes the provider name by removing diacritics, punctuation, and whitespace,
     * and converting it to lowercase.
     * @param input The provider name to sanitize.
     * @returns A sanitized version of the provider name.
     */
    static sanitizeProviderName(input: string): string {
        if (!input || typeof input !== "string") {
            return "";
        }

        return input
            .normalize("NFKD")                     // decompose diacritical marks
            .replace(/[\u0300-\u036f]/g, "")      // strip diacritics (e.g., é → e)
            .replace(/[’‘“”]/g, "'")              // convert fancy quotes
            .replace(/[^a-zA-Z0-9\s]/g, "")       // remove punctuation/symbols but keep whitespace for now
            .replace(/\s+/g, "")                  // finally: remove ALL whitespace
            .toLowerCase();                       // lowercase everything
    }

    /**
     * Returns all notes from the claim's evidence as a single string.
     * @returns A string that combines all notes from the claim and its evidence,
     */
    stringifyEvidenceNotes(): string {
        // Flatten all notes from all evidence arrays
        return (this.evidence ?? [])
            .flat() // flatten ClaimEvidence[][]
            .map(e => (e.notes ?? [])) // get notes arrays
            .flat() // flatten into a single string[]
            .filter(Boolean) // remove empty strings or nulls
            .join(' •• '); // join with a separator
    }

    /**
     * Returns all notes from the claim's data actor notes as a single string.
     * @returns A string that combines all notes from the claim's data.actorNotes.
     */
    stringifyActorNotes(): string {
        // Combine with claim.data.notes, handling if it's an array or string
        return Array.isArray(this.data.actorNotes)
            ? this.data.actorNotes.filter(Boolean).join(' •• ')
            : (this.data.actorNotes || '');
    }

    /**
     * Returns all notes from the claim's data address notes as a single string.
     * @returns A string that combines all notes from the claim's data.addressNotes.
     */
    stringifyAddressNotes(): string {
        // Combine with claim.data.notes, handling if it's an array or string
        return Array.isArray(this.data.addressNotes)
            ? this.data.addressNotes.filter(Boolean).join(' •• ')
            : (this.data.addressNotes || '');
    }
}

