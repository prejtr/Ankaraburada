
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "account_deletion_requests": {
                  Row: {
                    "id": string,"processed_at": string | null,"reason": string | null,"requested_at": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"processed_at"?: string | null,"reason"?: string | null,"requested_at"?: string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "id"?: string,"processed_at"?: string | null,"reason"?: string | null,"requested_at"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "account_deletion_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ad_events_raw": {
                  Row: {
                    "created_at": string,"device_hash": string,"id": number,"kind": string,"placement_key": string | null,"subject_id": string,"subject_type": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"device_hash": string,"id"?: never,"kind": string,"placement_key"?: string | null,"subject_id": string,"subject_type": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"device_hash"?: string,"id"?: never,"kind"?: string,"placement_key"?: string | null,"subject_id"?: string,"subject_type"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ad_placements": {
                  Row: {
                    "description": string,"format": string,"inline_every": number | null,"is_enabled": boolean,"key": string,"max_active": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"format": string,"inline_every"?: number | null,"is_enabled"?: boolean,"key": string,"max_active"?: number
                  }
                  Update: {
                    "description"?: string,"format"?: string,"inline_every"?: number | null,"is_enabled"?: boolean,"key"?: string,"max_active"?: number
                  }
                  Relationships: [
                    
                  ]
                },"ad_stats_daily": {
                  Row: {
                    "clicks": number,"day": string,"impressions": number,"subject_id": string,"subject_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clicks"?: number,"day": string,"impressions"?: number,"subject_id": string,"subject_type": string
                  }
                  Update: {
                    "clicks"?: number,"day"?: string,"impressions"?: number,"subject_id"?: string,"subject_type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"advertisement_translations": {
                  Row: {
                    "ad_id": string,"cta_label": string | null,"locale": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ad_id": string,"cta_label"?: string | null,"locale": string,"title": string
                  }
                  Update: {
                    "ad_id"?: string,"cta_label"?: string | null,"locale"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "advertisement_translations_ad_id_fkey"
      columns: ["ad_id"]
isOneToOne: false
      referencedRelation: "advertisements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisement_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"advertisements": {
                  Row: {
                    "advertiser_name": string,"business_id": string | null,"created_at": string,"created_by": string | null,"daily_impression_cap": number | null,"ends_at": string,"event_id": string | null,"id": string,"image_path": string,"link_type": string,"payment_id": string | null,"place_id": string | null,"placement_key": string,"starts_at": string,"status": Database["public"]['Enums']["promo_status"],"target_category_id": string | null,"target_district_id": string | null,"target_locale": string | null,"updated_at": string,"url": string | null,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "advertiser_name": string,"business_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"daily_impression_cap"?: number | null,"ends_at": string,"event_id"?: string | null,"id"?: string,"image_path": string,"link_type": string,"payment_id"?: string | null,"place_id"?: string | null,"placement_key": string,"starts_at": string,"status"?: Database["public"]['Enums']["promo_status"],"target_category_id"?: string | null,"target_district_id"?: string | null,"target_locale"?: string | null,"updated_at"?: string,"url"?: string | null,"weight"?: number
                  }
                  Update: {
                    "advertiser_name"?: string,"business_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"daily_impression_cap"?: number | null,"ends_at"?: string,"event_id"?: string | null,"id"?: string,"image_path"?: string,"link_type"?: string,"payment_id"?: string | null,"place_id"?: string | null,"placement_key"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["promo_status"],"target_category_id"?: string | null,"target_district_id"?: string | null,"target_locale"?: string | null,"updated_at"?: string,"url"?: string | null,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "advertisements_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_placement_key_fkey"
      columns: ["placement_key"]
isOneToOne: false
      referencedRelation: "ad_placements"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "advertisements_target_category_id_fkey"
      columns: ["target_category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_target_district_id_fkey"
      columns: ["target_district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "advertisements_target_locale_fkey"
      columns: ["target_locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"amenities": {
                  Row: {
                    "icon": string,"id": string,"key": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "icon"?: string,"id"?: string,"key": string,"sort_order"?: number
                  }
                  Update: {
                    "icon"?: string,"id"?: string,"key"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"amenity_translations": {
                  Row: {
                    "amenity_id": string,"locale": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amenity_id": string,"locale": string,"name": string
                  }
                  Update: {
                    "amenity_id"?: string,"locale"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "amenity_translations_amenity_id_fkey"
      columns: ["amenity_id"]
isOneToOne: false
      referencedRelation: "amenities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "amenity_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"attribute_definition_translations": {
                  Row: {
                    "attribute_id": string,"help_text": string | null,"label": string,"locale": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attribute_id": string,"help_text"?: string | null,"label": string,"locale": string
                  }
                  Update: {
                    "attribute_id"?: string,"help_text"?: string | null,"label"?: string,"locale"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attribute_definition_translations_attribute_id_fkey"
      columns: ["attribute_id"]
isOneToOne: false
      referencedRelation: "attribute_definitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attribute_definition_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"attribute_definitions": {
                  Row: {
                    "category_id": string,"enum_options": (string)[] | null,"id": string,"is_filterable": boolean,"key": string,"max_value": number | null,"min_value": number | null,"sort_order": number,"type": Database["public"]['Enums']["attribute_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"enum_options"?: (string)[] | null,"id"?: string,"is_filterable"?: boolean,"key": string,"max_value"?: number | null,"min_value"?: number | null,"sort_order"?: number,"type": Database["public"]['Enums']["attribute_type"]
                  }
                  Update: {
                    "category_id"?: string,"enum_options"?: (string)[] | null,"id"?: string,"is_filterable"?: boolean,"key"?: string,"max_value"?: number | null,"min_value"?: number | null,"sort_order"?: number,"type"?: Database["public"]['Enums']["attribute_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "attribute_definitions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": number,"new_data": Json | null,"old_data": Json | null,"record_id": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"blocked_terms": {
                  Row: {
                    "created_at": string,"id": string,"term": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"term": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"term"?: string
                  }
                  Relationships: [
                    
                  ]
                },"business_accounts": {
                  Row: {
                    "created_at": string,"created_by": string | null,"display_name": string,"email": string | null,"id": string,"legal_name": string | null,"phone": string | null,"status": string,"tax_number": string | null,"tax_office": string | null,"updated_at": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"display_name": string,"email"?: string | null,"id"?: string,"legal_name"?: string | null,"phone"?: string | null,"status"?: string,"tax_number"?: string | null,"tax_office"?: string | null,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"display_name"?: string,"email"?: string | null,"id"?: string,"legal_name"?: string | null,"phone"?: string | null,"status"?: string,"tax_number"?: string | null,"tax_office"?: string | null,"updated_at"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_accounts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"business_claims": {
                  Row: {
                    "business_id": string,"contact_name": string,"contact_phone": string,"created_at": string,"evidence_paths": (string)[],"id": string,"note": string | null,"place_id": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"role_at_business": string | null,"status": Database["public"]['Enums']["request_status"],"submitted_by": string,"verification_method": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"contact_name": string,"contact_phone": string,"created_at"?: string,"evidence_paths"?: (string)[],"id"?: string,"note"?: string | null,"place_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"role_at_business"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"submitted_by": string,"verification_method"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"contact_name"?: string,"contact_phone"?: string,"created_at"?: string,"evidence_paths"?: (string)[],"id"?: string,"note"?: string | null,"place_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"role_at_business"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"submitted_by"?: string,"verification_method"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_claims_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_claims_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_claims_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_claims_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"business_members": {
                  Row: {
                    "business_id": string,"created_at": string,"role": Database["public"]['Enums']["business_member_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"role"?: Database["public"]['Enums']["business_member_role"],"user_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"role"?: Database["public"]['Enums']["business_member_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_members_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"business_subscriptions": {
                  Row: {
                    "business_id": string,"cancel_at_period_end": boolean,"created_at": string,"current_period_end": string,"current_period_start": string,"id": string,"plan_id": string,"provider": string,"provider_subscription_id": string | null,"status": Database["public"]['Enums']["subscription_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end": string,"current_period_start": string,"id"?: string,"plan_id": string,"provider"?: string,"provider_subscription_id"?: string | null,"status": Database["public"]['Enums']["subscription_status"],"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string,"current_period_start"?: string,"id"?: string,"plan_id"?: string,"provider"?: string,"provider_subscription_id"?: string | null,"status"?: Database["public"]['Enums']["subscription_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_subscriptions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "subscription_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"campaign_translations": {
                  Row: {
                    "body": string | null,"campaign_id": string,"locale": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"campaign_id": string,"locale": string,"title": string
                  }
                  Update: {
                    "body"?: string | null,"campaign_id"?: string,"locale"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_translations_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "business_id": string,"created_at": string,"created_by": string | null,"ends_at": string,"id": string,"image_path": string | null,"place_id": string,"starts_at": string,"status": Database["public"]['Enums']["promo_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"created_by"?: string | null,"ends_at": string,"id"?: string,"image_path"?: string | null,"place_id": string,"starts_at": string,"status"?: Database["public"]['Enums']["promo_status"],"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string,"id"?: string,"image_path"?: string | null,"place_id"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["promo_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaigns_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaigns_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "color": string | null,"cover_path": string | null,"created_at": string,"icon": string,"id": string,"is_active": boolean,"parent_id": string | null,"show_on_home": boolean,"slug": string,"sort_order": number,"updated_at": string,"virtual_filter": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"cover_path"?: string | null,"created_at"?: string,"icon"?: string,"id"?: string,"is_active"?: boolean,"parent_id"?: string | null,"show_on_home"?: boolean,"slug": string,"sort_order"?: number,"updated_at"?: string,"virtual_filter"?: Json | null
                  }
                  Update: {
                    "color"?: string | null,"cover_path"?: string | null,"created_at"?: string,"icon"?: string,"id"?: string,"is_active"?: boolean,"parent_id"?: string | null,"show_on_home"?: boolean,"slug"?: string,"sort_order"?: number,"updated_at"?: string,"virtual_filter"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"category_translations": {
                  Row: {
                    "category_id": string,"description": string | null,"locale": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"description"?: string | null,"locale": string,"name": string
                  }
                  Update: {
                    "category_id"?: string,"description"?: string | null,"locale"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_translations_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "category_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"curated_list_items": {
                  Row: {
                    "event_id": string | null,"id": string,"list_id": string,"place_id": string | null,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id"?: string | null,"id"?: string,"list_id": string,"place_id"?: string | null,"sort_order"?: number
                  }
                  Update: {
                    "event_id"?: string | null,"id"?: string,"list_id"?: string,"place_id"?: string | null,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "curated_list_items_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "curated_list_items_list_id_fkey"
      columns: ["list_id"]
isOneToOne: false
      referencedRelation: "curated_lists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "curated_list_items_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"curated_list_translations": {
                  Row: {
                    "description": string | null,"list_id": string,"locale": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"list_id": string,"locale": string,"title": string
                  }
                  Update: {
                    "description"?: string | null,"list_id"?: string,"locale"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "curated_list_translations_list_id_fkey"
      columns: ["list_id"]
isOneToOne: false
      referencedRelation: "curated_lists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "curated_list_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"curated_lists": {
                  Row: {
                    "cover_path": string | null,"created_at": string,"id": string,"is_demo": boolean,"slug": string,"sort_order": number,"status": Database["public"]['Enums']["content_status"],"updated_at": string,"visible_from": string | null,"visible_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cover_path"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"slug": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string,"visible_from"?: string | null,"visible_until"?: string | null
                  }
                  Update: {
                    "cover_path"?: string | null,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"slug"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string,"visible_from"?: string | null,"visible_until"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"district_translations": {
                  Row: {
                    "district_id": string,"locale": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "district_id": string,"locale": string,"name": string
                  }
                  Update: {
                    "district_id"?: string,"locale"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "district_translations_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "district_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"districts": {
                  Row: {
                    "boundary": unknown,"center": unknown,"created_at": string,"id": string,"is_active": boolean,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "boundary"?: unknown,"center"?: unknown,"created_at"?: string,"id"?: string,"is_active"?: boolean,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "boundary"?: unknown,"center"?: unknown,"created_at"?: string,"id"?: string,"is_active"?: boolean,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"event_translations": {
                  Row: {
                    "description": string | null,"event_id": string,"locale": string,"search_text": string | null,"summary": string | null,"title": string,"translation_status": Database["public"]['Enums']["translation_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"event_id": string,"locale": string,"search_text"?: never,"summary"?: string | null,"title": string,"translation_status"?: Database["public"]['Enums']["translation_status"]
                  }
                  Update: {
                    "description"?: string | null,"event_id"?: string,"locale"?: string,"search_text"?: never,"summary"?: string | null,"title"?: string,"translation_status"?: Database["public"]['Enums']["translation_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_translations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    }
                  ]
                },"events": {
                  Row: {
                    "category_id": string | null,"cover_path": string | null,"created_at": string,"created_by": string | null,"district_id": string | null,"ends_at": string | null,"id": string,"is_demo": boolean,"is_free": boolean,"location": unknown,"organizer": string | null,"place_id": string | null,"price_from": number | null,"slug": string,"source_type": string,"source_url": string | null,"starts_at": string,"status": Database["public"]['Enums']["content_status"],"ticket_url": string | null,"updated_at": string,"venue_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"district_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_demo"?: boolean,"is_free"?: boolean,"location"?: unknown,"organizer"?: string | null,"place_id"?: string | null,"price_from"?: number | null,"slug": string,"source_type"?: string,"source_url"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["content_status"],"ticket_url"?: string | null,"updated_at"?: string,"venue_name"?: string | null
                  }
                  Update: {
                    "category_id"?: string | null,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"district_id"?: string | null,"ends_at"?: string | null,"id"?: string,"is_demo"?: boolean,"is_free"?: boolean,"location"?: unknown,"organizer"?: string | null,"place_id"?: string | null,"price_from"?: number | null,"slug"?: string,"source_type"?: string,"source_url"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["content_status"],"ticket_url"?: string | null,"updated_at"?: string,"venue_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"place_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"place_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"place_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorites_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"home_sections": {
                  Row: {
                    "ad_placement_key": string | null,"curated_list_id": string | null,"is_enabled": boolean,"item_limit": number,"key": string,"kind": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ad_placement_key"?: string | null,"curated_list_id"?: string | null,"is_enabled"?: boolean,"item_limit"?: number,"key": string,"kind": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "ad_placement_key"?: string | null,"curated_list_id"?: string | null,"is_enabled"?: boolean,"item_limit"?: number,"key"?: string,"kind"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "home_sections_curated_list_id_fkey"
      columns: ["curated_list_id"]
isOneToOne: false
      referencedRelation: "curated_lists"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "created_at": string,"id": string,"invoice_number": string | null,"issued_at": string | null,"payment_id": string,"pdf_path": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"invoice_number"?: string | null,"issued_at"?: string | null,"payment_id": string,"pdf_path"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"invoice_number"?: string | null,"issued_at"?: string | null,"payment_id"?: string,"pdf_path"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"locales": {
                  Row: {
                    "code": string,"is_default": boolean,"is_enabled": boolean,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"is_default"?: boolean,"is_enabled"?: boolean,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "code"?: string,"is_default"?: boolean,"is_enabled"?: boolean,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"moderation_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": number,"metadata": NonNullable<Json>,"reason": string | null,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"metadata"?: NonNullable<Json>,"reason"?: string | null,"target_id": string,"target_type": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: never,"metadata"?: NonNullable<Json>,"reason"?: string | null,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"data": NonNullable<Json>,"id": string,"read_at": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"opening_hour_exceptions": {
                  Row: {
                    "closes": string | null,"date": string,"id": string,"is_closed": boolean,"note": string | null,"opens": string | null,"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closes"?: string | null,"date": string,"id"?: string,"is_closed"?: boolean,"note"?: string | null,"opens"?: string | null,"place_id": string
                  }
                  Update: {
                    "closes"?: string | null,"date"?: string,"id"?: string,"is_closed"?: boolean,"note"?: string | null,"opens"?: string | null,"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "opening_hour_exceptions_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"opening_hours": {
                  Row: {
                    "closes": string,"id": string,"opens": string,"place_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closes": string,"id"?: string,"opens": string,"place_id": string,"weekday": number
                  }
                  Update: {
                    "closes"?: string,"id"?: string,"opens"?: string,"place_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "opening_hours_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_provider_events": {
                  Row: {
                    "error": string | null,"event_id": string,"event_type": string,"id": number,"payload": NonNullable<Json>,"processed_at": string | null,"provider": string,"received_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "error"?: string | null,"event_id": string,"event_type": string,"id"?: never,"payload": NonNullable<Json>,"processed_at"?: string | null,"provider": string,"received_at"?: string
                  }
                  Update: {
                    "error"?: string | null,"event_id"?: string,"event_type"?: string,"id"?: never,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"provider"?: string,"received_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"business_id": string | null,"created_at": string,"currency": string,"id": string,"notes": string | null,"paid_at": string | null,"payer_name": string | null,"provider": string,"provider_payment_id": string | null,"purpose": Database["public"]['Enums']["payment_purpose"],"recorded_by": string | null,"reference_id": string | null,"status": Database["public"]['Enums']["payment_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"business_id"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"payer_name"?: string | null,"provider"?: string,"provider_payment_id"?: string | null,"purpose": Database["public"]['Enums']["payment_purpose"],"recorded_by"?: string | null,"reference_id"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"payer_name"?: string | null,"provider"?: string,"provider_payment_id"?: string | null,"purpose"?: Database["public"]['Enums']["payment_purpose"],"recorded_by"?: string | null,"reference_id"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"permissions": {
                  Row: {
                    "admin_only": boolean,"description": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_only"?: boolean,"description": string,"key": string
                  }
                  Update: {
                    "admin_only"?: boolean,"description"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"place_amenities": {
                  Row: {
                    "amenity_id": string,"note": string | null,"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amenity_id": string,"note"?: string | null,"place_id": string
                  }
                  Update: {
                    "amenity_id"?: string,"note"?: string | null,"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_amenities_amenity_id_fkey"
      columns: ["amenity_id"]
isOneToOne: false
      referencedRelation: "amenities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_amenities_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_attribute_values": {
                  Row: {
                    "attribute_id": string,"place_id": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "attribute_id": string,"place_id": string,"value": NonNullable<Json>
                  }
                  Update: {
                    "attribute_id"?: string,"place_id"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_attribute_values_attribute_id_fkey"
      columns: ["attribute_id"]
isOneToOne: false
      referencedRelation: "attribute_definitions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_attribute_values_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_categories": {
                  Row: {
                    "category_id": string,"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"place_id": string
                  }
                  Update: {
                    "category_id"?: string,"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_categories_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_categories_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_edit_requests": {
                  Row: {
                    "business_id": string,"changes": NonNullable<Json>,"created_at": string,"id": string,"place_id": string,"requested_by": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["request_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"changes": NonNullable<Json>,"created_at"?: string,"id"?: string,"place_id": string,"requested_by": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["request_status"]
                  }
                  Update: {
                    "business_id"?: string,"changes"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"place_id"?: string,"requested_by"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["request_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_edit_requests_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_edit_requests_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_edit_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_edit_requests_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"place_events_raw": {
                  Row: {
                    "created_at": string,"device_hash": string,"id": number,"kind": string,"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"device_hash": string,"id"?: never,"kind": string,"place_id": string
                  }
                  Update: {
                    "created_at"?: string,"device_hash"?: string,"id"?: never,"kind"?: string,"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_events_raw_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_photos": {
                  Row: {
                    "attribution": string | null,"blurhash": string | null,"caption": string | null,"created_at": string,"height": number | null,"id": string,"place_id": string,"review_id": string | null,"sort_order": number,"source": Database["public"]['Enums']["photo_source"],"status": Database["public"]['Enums']["moderation_status"],"storage_bucket": string,"storage_path": string,"uploaded_by": string | null,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attribution"?: string | null,"blurhash"?: string | null,"caption"?: string | null,"created_at"?: string,"height"?: number | null,"id"?: string,"place_id": string,"review_id"?: string | null,"sort_order"?: number,"source": Database["public"]['Enums']["photo_source"],"status"?: Database["public"]['Enums']["moderation_status"],"storage_bucket"?: string,"storage_path": string,"uploaded_by"?: string | null,"width"?: number | null
                  }
                  Update: {
                    "attribution"?: string | null,"blurhash"?: string | null,"caption"?: string | null,"created_at"?: string,"height"?: number | null,"id"?: string,"place_id"?: string,"review_id"?: string | null,"sort_order"?: number,"source"?: Database["public"]['Enums']["photo_source"],"status"?: Database["public"]['Enums']["moderation_status"],"storage_bucket"?: string,"storage_path"?: string,"uploaded_by"?: string | null,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_photos_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_photos_review_fk"
      columns: ["review_id"]
isOneToOne: false
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_photos_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"place_price_translations": {
                  Row: {
                    "label": string,"locale": string,"note": string | null,"price_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "label": string,"locale": string,"note"?: string | null,"price_id": string
                  }
                  Update: {
                    "label"?: string,"locale"?: string,"note"?: string | null,"price_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_price_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "place_price_translations_price_id_fkey"
      columns: ["price_id"]
isOneToOne: false
      referencedRelation: "place_prices"
      referencedColumns: ["id"]
    }
                  ]
                },"place_prices": {
                  Row: {
                    "amount": number | null,"currency": string,"id": string,"place_id": string,"sort_order": number,"updated_at": string,"valid_from": string | null,"valid_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"currency"?: string,"id"?: string,"place_id": string,"sort_order"?: number,"updated_at"?: string,"valid_from"?: string | null,"valid_until"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"currency"?: string,"id"?: string,"place_id"?: string,"sort_order"?: number,"updated_at"?: string,"valid_from"?: string | null,"valid_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_prices_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_stats_daily": {
                  Row: {
                    "day": string,"direction_clicks": number,"favorites": number,"phone_clicks": number,"place_id": string,"views": number,"website_clicks": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"direction_clicks"?: number,"favorites"?: number,"phone_clicks"?: number,"place_id": string,"views"?: number,"website_clicks"?: number
                  }
                  Update: {
                    "day"?: string,"direction_clicks"?: number,"favorites"?: number,"phone_clicks"?: number,"place_id"?: string,"views"?: number,"website_clicks"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_stats_daily_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_suggestions": {
                  Row: {
                    "address": string | null,"business_id": string | null,"category_id": string | null,"created_at": string,"created_place_id": string | null,"district_id": string | null,"id": string,"location": unknown,"name": string,"note": string | null,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["request_status"],"submitted_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"business_id"?: string | null,"category_id"?: string | null,"created_at"?: string,"created_place_id"?: string | null,"district_id"?: string | null,"id"?: string,"location"?: unknown,"name": string,"note"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"submitted_by": string
                  }
                  Update: {
                    "address"?: string | null,"business_id"?: string | null,"category_id"?: string | null,"created_at"?: string,"created_place_id"?: string | null,"district_id"?: string | null,"id"?: string,"location"?: unknown,"name"?: string,"note"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"submitted_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_suggestions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_created_place_id_fkey"
      columns: ["created_place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_suggestions_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"place_tags": {
                  Row: {
                    "place_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "place_id": string,"tag_id": string
                  }
                  Update: {
                    "place_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_tags_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"place_translations": {
                  Row: {
                    "description": string | null,"directions_note": string | null,"locale": string,"name": string,"place_id": string,"search_text": string | null,"short_description": string | null,"translation_status": Database["public"]['Enums']["translation_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"directions_note"?: string | null,"locale": string,"name": string,"place_id": string,"search_text"?: never,"short_description"?: string | null,"translation_status"?: Database["public"]['Enums']["translation_status"],"updated_at"?: string
                  }
                  Update: {
                    "description"?: string | null,"directions_note"?: string | null,"locale"?: string,"name"?: string,"place_id"?: string,"search_text"?: never,"short_description"?: string | null,"translation_status"?: Database["public"]['Enums']["translation_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "place_translations_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"place_verifications": {
                  Row: {
                    "id": string,"method": string,"note": string | null,"place_id": string,"source_url": string | null,"verified_at": string,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"method": string,"note"?: string | null,"place_id": string,"source_url"?: string | null,"verified_at"?: string,"verified_by"?: string | null
                  }
                  Update: {
                    "id"?: string,"method"?: string,"note"?: string | null,"place_id"?: string,"source_url"?: string | null,"verified_at"?: string,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_verifications_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_verifications_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"places": {
                  Row: {
                    "address": string,"business_id": string | null,"cover_photo_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"district_id": string,"email": string | null,"favorite_count": number,"id": string,"instagram": string | null,"is_demo": boolean,"is_free": boolean,"last_verified_at": string | null,"last_verified_by": string | null,"location": unknown,"phone": string | null,"postal_code": string | null,"price_note_required": boolean,"primary_category_id": string,"published_at": string | null,"rating_avg": number,"rating_count": number,"slug": string,"source_type": string,"source_url": string | null,"status": Database["public"]['Enums']["content_status"],"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"business_id"?: string | null,"cover_photo_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"district_id": string,"email"?: string | null,"favorite_count"?: number,"id"?: string,"instagram"?: string | null,"is_demo"?: boolean,"is_free"?: boolean,"last_verified_at"?: string | null,"last_verified_by"?: string | null,"location": unknown,"phone"?: string | null,"postal_code"?: string | null,"price_note_required"?: boolean,"primary_category_id": string,"published_at"?: string | null,"rating_avg"?: number,"rating_count"?: number,"slug": string,"source_type"?: string,"source_url"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "address"?: string,"business_id"?: string | null,"cover_photo_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"district_id"?: string,"email"?: string | null,"favorite_count"?: number,"id"?: string,"instagram"?: string | null,"is_demo"?: boolean,"is_free"?: boolean,"last_verified_at"?: string | null,"last_verified_by"?: string | null,"location"?: unknown,"phone"?: string | null,"postal_code"?: string | null,"price_note_required"?: boolean,"primary_category_id"?: string,"published_at"?: string | null,"rating_avg"?: number,"rating_count"?: number,"slug"?: string,"source_type"?: string,"source_url"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "places_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_cover_photo_fk"
      columns: ["cover_photo_id"]
isOneToOne: false
      referencedRelation: "place_photos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_last_verified_by_fkey"
      columns: ["last_verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "places_primary_category_id_fkey"
      columns: ["primary_category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"plan_requests": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"note": string | null,"plan_id": string,"requested_by": string | null,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["request_status"],"subscription_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"id"?: string,"note"?: string | null,"plan_id": string,"requested_by"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"subscription_id"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"note"?: string | null,"plan_id"?: string,"requested_by"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["request_status"],"subscription_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_requests_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_requests_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "subscription_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_requests_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_requests_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "business_subscriptions"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"created_at": string,"display_name": string,"id": string,"is_deleted": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name": string,"id": string,"is_deleted"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"is_deleted"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_tokens": {
                  Row: {
                    "created_at": string,"last_seen_at": string,"platform": string,"token": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"last_seen_at"?: string,"platform": string,"token": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"last_seen_at"?: string,"platform"?: string,"token"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"details": string | null,"handled_at": string | null,"handled_by": string | null,"id": string,"reason": string,"reporter_id": string | null,"resolution_note": string | null,"status": Database["public"]['Enums']["report_status"],"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"reason": string,"reporter_id"?: string | null,"resolution_note"?: string | null,"status"?: Database["public"]['Enums']["report_status"],"target_id": string,"target_type": string
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"reason"?: string,"reporter_id"?: string | null,"resolution_note"?: string | null,"status"?: Database["public"]['Enums']["report_status"],"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"review_replies": {
                  Row: {
                    "author_id": string | null,"body": string,"business_id": string,"created_at": string,"review_id": string,"status": Database["public"]['Enums']["review_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"business_id": string,"created_at"?: string,"review_id": string,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"business_id"?: string,"created_at"?: string,"review_id"?: string,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_replies_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_replies_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business_accounts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_replies_review_id_fkey"
      columns: ["review_id"]
isOneToOne: true
      referencedRelation: "reviews"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"locale": string,"moderation_reason": string | null,"place_id": string,"rating": number,"status": Database["public"]['Enums']["review_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"locale": string,"moderation_reason"?: string | null,"place_id": string,"rating": number,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"locale"?: string,"moderation_reason"?: string | null,"place_id"?: string,"rating"?: number,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "reviews_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"role_permissions": {
                  Row: {
                    "permission_key": string,"role_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role_key": string
                  }
                  Update: {
                    "permission_key"?: string,"role_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "role_permissions_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    }
                  ]
                },"roles": {
                  Row: {
                    "description": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"key": string
                  }
                  Update: {
                    "description"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sponsored_places": {
                  Row: {
                    "category_id": string | null,"created_at": string,"created_by": string | null,"daily_impression_cap": number | null,"district_id": string | null,"ends_at": string,"id": string,"payment_id": string | null,"place_id": string,"priority": number,"scope": string,"starts_at": string,"status": Database["public"]['Enums']["promo_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"daily_impression_cap"?: number | null,"district_id"?: string | null,"ends_at": string,"id"?: string,"payment_id"?: string | null,"place_id": string,"priority"?: number,"scope": string,"starts_at": string,"status"?: Database["public"]['Enums']["promo_status"],"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"daily_impression_cap"?: number | null,"district_id"?: string | null,"ends_at"?: string,"id"?: string,"payment_id"?: string | null,"place_id"?: string,"priority"?: number,"scope"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["promo_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sponsored_places_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sponsored_places_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sponsored_places_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sponsored_places_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sponsored_places_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "places"
      referencedColumns: ["id"]
    }
                  ]
                },"subscription_plan_translations": {
                  Row: {
                    "description": string | null,"locale": string,"name": string,"plan_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"locale": string,"name": string,"plan_id": string
                  }
                  Update: {
                    "description"?: string | null,"locale"?: string,"name"?: string,"plan_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscription_plan_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "subscription_plan_translations_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "subscription_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"subscription_plans": {
                  Row: {
                    "billing_interval": string,"code": string,"created_at": string,"currency": string,"features": NonNullable<Json>,"id": string,"is_active": boolean,"is_public": boolean,"price": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_interval": string,"code": string,"created_at"?: string,"currency"?: string,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_public"?: boolean,"price": number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "billing_interval"?: string,"code"?: string,"created_at"?: string,"currency"?: string,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_public"?: boolean,"price"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tag_translations": {
                  Row: {
                    "locale": string,"name": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "locale": string,"name": string,"tag_id": string
                  }
                  Update: {
                    "locale"?: string,"name"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tag_translations_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "tag_translations_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "id": string,"key": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"key": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: string,"key"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"user_bans": {
                  Row: {
                    "banned_by": string | null,"banned_until": string | null,"created_at": string,"reason": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "banned_by"?: string | null,"banned_until"?: string | null,"created_at"?: string,"reason": string,"user_id": string
                  }
                  Update: {
                    "banned_by"?: string | null,"banned_until"?: string | null,"created_at"?: string,"reason"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_bans_banned_by_fkey"
      columns: ["banned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_bans_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_permission_overrides": {
                  Row: {
                    "created_at": string,"granted": boolean,"granted_by": string | null,"permission_key": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted": boolean,"granted_by"?: string | null,"permission_key": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted"?: boolean,"granted_by"?: string | null,"permission_key"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_permission_overrides_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_permission_overrides_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "user_permission_overrides_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"role_key": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"role_key": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"role_key"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_role_key_fkey"
      columns: ["role_key"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_settings": {
                  Row: {
                    "email_marketing_consent": boolean,"kvkk_notice_accepted_at": string | null,"locale": string,"push_enabled": boolean,"terms_accepted_at": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email_marketing_consent"?: boolean,"kvkk_notice_accepted_at"?: string | null,"locale"?: string,"push_enabled"?: boolean,"terms_accepted_at"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "email_marketing_consent"?: boolean,"kvkk_notice_accepted_at"?: string | null,"locale"?: string,"push_enabled"?: boolean,"terms_accepted_at"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_settings_locale_fkey"
      columns: ["locale"]
isOneToOne: false
      referencedRelation: "locales"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "user_settings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "ab_normalize":
{ Args: { "input": string }; Returns: string
                           },
"ab_slugify":
{ Args: { "input": string }; Returns: string
                           },
"admin_assign_subscription":
{ Args: { "p_amount"?: number,"p_business": string,"p_months": number,"p_note"?: string,"p_plan": string,"p_status"?: Database["public"]['Enums']["subscription_status"] }; Returns: string
                           },
"admin_cancel_subscription":
{ Args: { "p_immediate"?: boolean,"p_note"?: string,"p_subscription": string }; Returns: undefined
                           },
"admin_dashboard_counts":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_event_editor":
{ Args: { "p_id": string }; Returns: Json
                           },
"admin_extend_subscription":
{ Args: { "p_amount"?: number,"p_months": number,"p_note"?: string,"p_subscription": string }; Returns: undefined
                           },
"admin_list_events":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_query"?: string,"p_status"?: Database["public"]['Enums']["content_status"] }; Returns: {
              "ends_at": string,"id": string,"is_demo": boolean,"place_id": string,"slug": string,"starts_at": string,"status": Database["public"]['Enums']["content_status"],"title": string,"total_count": number
            }[]
                           },
"admin_list_payments":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_list_places":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_query"?: string,"p_status"?: Database["public"]['Enums']["content_status"] }; Returns: {
              "business_id": string,"district_id": string,"id": string,"is_demo": boolean,"last_verified_at": string,"name": string,"primary_category_id": string,"slug": string,"status": Database["public"]['Enums']["content_status"],"total_count": number,"updated_at": string
            }[]
                           },
"admin_list_plan_requests":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_list_plans":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_list_promotions":
{ Args: { "p_kind"?: string,"p_status"?: string }; Returns: Json
                           },
"admin_list_subscriptions":
{ Args: { "p_status"?: string }; Returns: Json
                           },
"admin_list_users":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_query"?: string }; Returns: {
              "ban_reason": string,"banned_until": string,"created_at": string,"display_name": string,"email": string,"id": string,"is_banned": boolean,"last_sign_in_at": string,"roles": (string)[],"total_count": number
            }[]
                           },
"admin_mark_payment":
{ Args: { "p_note"?: string,"p_payment": string,"p_reference"?: string,"p_status": Database["public"]['Enums']["payment_status"] }; Returns: undefined
                           },
"admin_place_editor":
{ Args: { "p_id": string }; Returns: Json
                           },
"admin_promotion_editor":
{ Args: { "p_id": string,"p_kind": string }; Returns: Json
                           },
"admin_record_invoice":
{ Args: { "p_invoice_number": string,"p_issued_at"?: string,"p_payment": string }; Returns: string
                           },
"admin_review_plan_request":
{ Args: { "p_decision": string,"p_months"?: number,"p_note"?: string,"p_request": string }; Returns: string
                           },
"admin_save_ad":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_event":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_place":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_plan":
{ Args: { "p": Json }; Returns: string
                           },
"admin_save_sponsorship":
{ Args: { "p": Json }; Returns: string
                           },
"admin_set_permission_override":
{ Args: { "p_granted": boolean,"p_permission": string,"p_user": string }; Returns: undefined
                           },
"admin_set_role":
{ Args: { "p_enabled": boolean,"p_role": string,"p_user": string }; Returns: undefined
                           },
"block_review_author":
{ Args: { "p_review_id": string }; Returns: undefined
                           },
"business_add_member":
{ Args: { "p_business": string,"p_email": string,"p_role": Database["public"]['Enums']["business_member_role"] }; Returns: string
                           },
"business_add_photo":
{ Args: { "p_caption"?: string,"p_path": string,"p_place": string }; Returns: string
                           },
"business_billing":
{ Args: { "p_business": string }; Returns: Json
                           },
"business_cancel_edit_request":
{ Args: { "p_id": string }; Returns: undefined
                           },
"business_cancel_plan_request":
{ Args: { "p_request": string }; Returns: undefined
                           },
"business_dashboard":
{ Args: { "p_business": string }; Returns: Json
                           },
"business_list_members":
{ Args: { "p_business": string }; Returns: {
              "created_at": string,"display_name": string,"email": string,"role": Database["public"]['Enums']["business_member_role"],"user_id": string
            }[]
                           },
"business_list_reviews":
{ Args: { "p_business": string,"p_limit"?: number,"p_offset"?: number,"p_unreplied"?: boolean }; Returns: {
              "author_name": string,"body": string,"created_at": string,"id": string,"locale": string,"place_id": string,"place_name": string,"rating": number,"reply_body": string,"reply_status": Database["public"]['Enums']["review_status"],"reply_updated_at": string,"total_count": number
            }[]
                           },
"business_place_editor":
{ Args: { "p_place": string }; Returns: Json
                           },
"business_promotions":
{ Args: { "p_business": string }; Returns: Json
                           },
"business_remove_member":
{ Args: { "p_business": string,"p_user": string }; Returns: undefined
                           },
"business_reply_review":
{ Args: { "p_body": string,"p_review": string }; Returns: undefined
                           },
"business_request_edit":
{ Args: { "p_changes": Json,"p_place": string }; Returns: string
                           },
"business_request_plan":
{ Args: { "p_business": string,"p_note"?: string,"p_plan": string }; Returns: string
                           },
"business_save_campaign":
{ Args: { "p": Json }; Returns: string
                           },
"business_save_place":
{ Args: { "p": Json }; Returns: undefined
                           },
"business_search_places":
{ Args: { "p_business": string,"p_limit"?: number,"p_query": string }; Returns: {
              "address": string,"district": string,"id": string,"is_claimed": boolean,"my_claim_status": Database["public"]['Enums']["request_status"],"name": string,"slug": string
            }[]
                           },
"business_set_cancel_at_period_end":
{ Args: { "p_business": string,"p_cancel": boolean }; Returns: undefined
                           },
"business_set_member_role":
{ Args: { "p_business": string,"p_role": Database["public"]['Enums']["business_member_role"],"p_user": string }; Returns: undefined
                           },
"business_stats":
{ Args: { "p_business": string,"p_days"?: number }; Returns: {
              "day": string,"direction_clicks": number,"favorites": number,"phone_clicks": number,"views": number,"website_clicks": number
            }[]
                           },
"business_submit_claim":
{ Args: { "p_business": string,"p_contact_name": string,"p_contact_phone": string,"p_evidence"?: (string)[],"p_note"?: string,"p_place": string,"p_role"?: string }; Returns: string
                           },
"create_business_account":
{ Args: { "p_display_name": string,"p_email"?: string,"p_legal_name"?: string,"p_phone"?: string,"p_tax_number"?: string,"p_tax_office"?: string }; Returns: string
                           },
"custom_access_token_hook":
{ Args: { "event": Json }; Returns: Json
                           },
"delete_my_account":
{ Args: { "p_reason"?: string }; Returns: undefined
                           },
"get_ad_placements":
{ Args: Record<PropertyKey, never>; Returns: {
              "format": string,"inline_every": number,"key": string
            }[]
                           },
"get_ads":
{ Args: { "p_category"?: string,"p_district"?: string,"p_limit"?: number,"p_locale"?: string,"p_placement": string }; Returns: {
              "ad_id": string,"advertiser_name": string,"cta_label": string,"event_id": string,"image_path": string,"link_type": string,"place_id": string,"title": string,"url": string
            }[]
                           },
"get_ads_json":
{ Args: { "p_category"?: string,"p_district"?: string,"p_limit"?: number,"p_locale"?: string,"p_placement": string }; Returns: Json
                           },
"get_event_detail":
{ Args: { "p_locale"?: string,"p_slug": string }; Returns: Json
                           },
"get_home_feed":
{ Args: { "p_locale"?: string }; Returns: Json
                           },
"get_my_blocks":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"display_name": string,"user_id": string
            }[]
                           },
"get_my_businesses":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_my_favorites":
{ Args: { "p_locale"?: string }; Returns: {
              "cover_blurhash": string,"cover_path": string,"district_id": string,"favorited_at": string,"id": string,"is_demo": boolean,"is_free": boolean,"is_open": boolean,"lat": number,"lng": number,"name": string,"primary_category_id": string,"rating_avg": number,"rating_count": number,"short_description": string,"slug": string
            }[]
                           },
"get_my_staff_context":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_place_detail":
{ Args: { "p_locale"?: string,"p_slug": string }; Returns: Json
                           },
"get_sponsored_cards":
{ Args: { "p_category"?: string,"p_district"?: string,"p_limit"?: number,"p_locale"?: string,"p_scope": string }; Returns: Json
                           },
"get_sponsored_places":
{ Args: { "p_category"?: string,"p_district"?: string,"p_limit"?: number,"p_scope": string }; Returns: {
              "place_id": string,"sponsorship_id": string
            }[]
                           },
"get_upcoming_events":
{ Args: { "p_district"?: string,"p_free_only"?: boolean,"p_limit"?: number,"p_locale"?: string,"p_offset"?: number,"p_until"?: string }; Returns: Json
                           },
"handle_report":
{ Args: { "p_note"?: string,"p_report": string,"p_status": Database["public"]['Enums']["report_status"] }; Returns: undefined
                           },
"is_place_open":
{ Args: { "p_at"?: string,"p_place": string }; Returns: boolean
                           },
"moderate_ban_user":
{ Args: { "p_reason": string,"p_until"?: string,"p_user": string }; Returns: undefined
                           },
"moderate_campaign":
{ Args: { "p_approve": boolean,"p_campaign": string,"p_note"?: string }; Returns: undefined
                           },
"moderate_photo":
{ Args: { "p_approve": boolean,"p_photo": string,"p_reason"?: string }; Returns: undefined
                           },
"moderate_review":
{ Args: { "p_reason"?: string,"p_review": string,"p_status": Database["public"]['Enums']["review_status"] }; Returns: undefined
                           },
"moderate_unban_user":
{ Args: { "p_reason"?: string,"p_user": string }; Returns: undefined
                           },
"place_cards":
{ Args: { "p_ids": (string)[],"p_locale"?: string }; Returns: {
              "cover_blurhash": string,"cover_path": string,"district_id": string,"id": string,"is_demo": boolean,"is_free": boolean,"is_open": boolean,"lat": number,"lng": number,"name": string,"primary_category_id": string,"rating_avg": number,"rating_count": number,"short_description": string,"slug": string
            }[]
                           },
"promotion_stats":
{ Args: { "p_days"?: number,"p_id": string,"p_kind": string }; Returns: {
              "clicks": number,"day": string,"impressions": number
            }[]
                           },
"review_claim":
{ Args: { "p_approve": boolean,"p_claim": string,"p_method"?: string,"p_note"?: string }; Returns: undefined
                           },
"review_edit_request":
{ Args: { "p_approve": boolean,"p_note"?: string,"p_request": string }; Returns: undefined
                           },
"review_suggestion":
{ Args: { "p_created_place"?: string,"p_note"?: string,"p_status": Database["public"]['Enums']["request_status"],"p_suggestion": string }; Returns: undefined
                           },
"search_places":
{ Args: { "p_category"?: string,"p_district"?: string,"p_free_only"?: boolean,"p_lat"?: number,"p_limit"?: number,"p_lng"?: number,"p_locale"?: string,"p_offset"?: number,"p_open_now"?: boolean,"p_query"?: string,"p_radius_m"?: number,"p_sort"?: string,"p_tag"?: string }; Returns: {
              "cover_blurhash": string,"cover_path": string,"cover_photo_id": string,"distance_m": number,"district_id": string,"id": string,"is_demo": boolean,"is_free": boolean,"is_open": boolean,"last_verified_at": string,"lat": number,"lng": number,"name": string,"primary_category_id": string,"rating_avg": number,"rating_count": number,"relevance": number,"short_description": string,"slug": string,"translation_status": Database["public"]['Enums']["translation_status"]
            }[]
                           },
"track_events":
{ Args: { "p_device_hash": string,"p_events": Json }; Returns: number
                           },
"track_events_limited":
{ Args: { "p_device_hash": string,"p_events": Json,"p_rate_key": string }; Returns: number
                           },
"unblock_user":
{ Args: { "p_user_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "attribute_type": "boolean"|"integer"|"number"|"text"|"enum","business_member_role": "owner"|"manager"|"editor","content_status": "draft"|"pending"|"published"|"rejected"|"archived","moderation_status": "pending"|"approved"|"rejected","payment_purpose": "subscription"|"sponsorship"|"advertisement","payment_status": "pending"|"succeeded"|"failed"|"refunded","photo_source": "editorial"|"business"|"user","promo_status": "draft"|"pending"|"active"|"paused"|"ended"|"rejected","report_status": "open"|"in_review"|"resolved"|"dismissed","request_status": "pending"|"approved"|"rejected"|"cancelled","review_status": "published"|"pending"|"hidden"|"removed","subscription_status": "trialing"|"active"|"past_due"|"canceled"|"expired","translation_status": "missing"|"machine"|"reviewed"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "attribute_type": ["boolean", "integer", "number", "text", "enum"],"business_member_role": ["owner", "manager", "editor"],"content_status": ["draft", "pending", "published", "rejected", "archived"],"moderation_status": ["pending", "approved", "rejected"],"payment_purpose": ["subscription", "sponsorship", "advertisement"],"payment_status": ["pending", "succeeded", "failed", "refunded"],"photo_source": ["editorial", "business", "user"],"promo_status": ["draft", "pending", "active", "paused", "ended", "rejected"],"report_status": ["open", "in_review", "resolved", "dismissed"],"request_status": ["pending", "approved", "rejected", "cancelled"],"review_status": ["published", "pending", "hidden", "removed"],"subscription_status": ["trialing", "active", "past_due", "canceled", "expired"],"translation_status": ["missing", "machine", "reviewed"]
          }
        }
} as const
