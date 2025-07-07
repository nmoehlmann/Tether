using Npgsql;
using Tether2._0.Models;
using System.Collections.Generic;

namespace Tether2._0.Repositories
{
    public class DirectMessagesRepository
    {
        private readonly string _connStr;

        public DirectMessagesRepository()
        {
            _connStr = ConfigurationHelper.GetConnectionString("DefaultConnection");
        }

        private DirectMessage ReadMessage(NpgsqlDataReader reader)
        {
            return new DirectMessage
            {
                Id = reader.GetInt32(reader.GetOrdinal("id")),
                ThreadId = reader.GetInt32(reader.GetOrdinal("direct_message_thread_id")),
                SenderId = reader.GetInt32(reader.GetOrdinal("sender_id")),
                Content = reader["content"] as string ?? string.Empty,
                EmbedUrl = reader["embed_url"] as string,
                EmbedType = reader["embed_type"] as string,
                EmbedTitle = reader["embed_title"] as string,
                SentAt = reader.GetDateTime(reader.GetOrdinal("sent_at"))
            };
        }

        public DirectMessage CreateMessage(DirectMessage message)
        {
            string sql = @"
                INSERT INTO direct_messages (direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at)
                VALUES (@direct_message_thread_id, @sender_id, @content, @embed_url, @embed_type, @embed_title, @sent_at)
                RETURNING id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@direct_message_thread_id", message.ThreadId);
            cmd.Parameters.AddWithValue("@sender_id", message.SenderId);
            cmd.Parameters.AddWithValue("@content", message.Content ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_url", message.EmbedUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_type", message.EmbedType ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_title", message.EmbedTitle ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@sent_at", message.SentAt);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessage(reader);
            }
            return null;
        }

        public DirectMessage GetMessageById(int id)
        {
            string sql = @"
                SELECT id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                FROM direct_messages
                WHERE id = @id
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessage(reader);
            }
            return null;
        }

        public IEnumerable<DirectMessage> GetMessagesForThread(int threadId)
        {
            var messages = new List<DirectMessage>();
            string sql = @"
                SELECT id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
                FROM direct_messages
                WHERE direct_message_thread_id = @thread_id
                ORDER BY sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@thread_id", threadId);

            using var reader = cmd.ExecuteReader();
            while (reader.Read())
            {
                messages.Add(ReadMessage(reader));
            }
            return messages;
        }

        public DirectMessage UpdateMessage(DirectMessage message)
        {
            string sql = @"
                UPDATE direct_messages
                SET content = @content,
                    embed_url = @embed_url,
                    embed_type = @embed_type,
                    embed_title = @embed_title
                WHERE id = @id
                RETURNING id, direct_message_thread_id, sender_id, content, embed_url, embed_type, embed_title, sent_at
            ";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", message.Id);
            cmd.Parameters.AddWithValue("@content", message.Content ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_url", message.EmbedUrl ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_type", message.EmbedType ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("@embed_title", message.EmbedTitle ?? (object)DBNull.Value);

            using var reader = cmd.ExecuteReader();
            if (reader.Read())
            {
                return ReadMessage(reader);
            }
            return null;
        }

        public bool DeleteMessage(int id)
        {
            string sql = "DELETE FROM direct_messages WHERE id = @id";
            using var dataSource = NpgsqlDataSource.Create(_connStr);
            using var cmd = dataSource.CreateCommand(sql);
            cmd.Parameters.AddWithValue("@id", id);
            int affected = cmd.ExecuteNonQuery();
            return affected > 0;
        }
    }
}